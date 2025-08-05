const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

class SystemMonitorDB {
    constructor(dbPath = null) {
        // Use provided path or default to data directory
        this.dbPath = dbPath || path.join(__dirname, 'data', 'systems.db');
        
        // Ensure data directory exists
        const dataDir = path.dirname(this.dbPath);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
        
        this.db = null;
        this.init();
    }

    init() {
        try {
            this.db = new Database(this.dbPath);
            this.db.pragma('journal_mode = WAL');
            this.createTables();
            this.prepareStatements();
            console.log('Database initialized successfully at:', this.dbPath);
        } catch (error) {
            console.error('Error initializing database:', error);
            throw error;
        }
    }

    createTables() {
        // Systems table
        const createSystemsTable = `
            CREATE TABLE IF NOT EXISTS systems (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                machine_id TEXT NOT NULL UNIQUE,
                hostname TEXT,
                os_type TEXT,
                os_version TEXT,
                disk_encrypted BOOLEAN DEFAULT 0,
                os_updated BOOLEAN DEFAULT 0,
                antivirus_active BOOLEAN DEFAULT 0,
                sleep_configured BOOLEAN DEFAULT 0,
                overall_status TEXT DEFAULT 'unknown',
                issue_count INTEGER DEFAULT 0,
                last_checkin DATETIME,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `;

        // System history table for tracking changes
        const createHistoryTable = `
            CREATE TABLE IF NOT EXISTS system_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                machine_id TEXT NOT NULL,
                hostname TEXT,
                os_type TEXT,
                os_version TEXT,
                disk_encrypted BOOLEAN DEFAULT 0,
                os_updated BOOLEAN DEFAULT 0,
                antivirus_active BOOLEAN DEFAULT 0,
                sleep_configured BOOLEAN DEFAULT 0,
                overall_status TEXT DEFAULT 'unknown',
                issue_count INTEGER DEFAULT 0,
                check_details TEXT,
                checkin_time DATETIME,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (machine_id) REFERENCES systems (machine_id)
            )
        `;

        this.db.exec(createSystemsTable);
        this.db.exec(createHistoryTable);

        // Create indexes for better performance
        const createIndexes = `
            CREATE INDEX IF NOT EXISTS idx_machine_id ON systems(machine_id);
            CREATE INDEX IF NOT EXISTS idx_last_checkin ON systems(last_checkin);
            CREATE INDEX IF NOT EXISTS idx_overall_status ON systems(overall_status);
            CREATE INDEX IF NOT EXISTS idx_history_machine_id ON system_history(machine_id);
            CREATE INDEX IF NOT EXISTS idx_history_checkin_time ON system_history(checkin_time);
        `;

        this.db.exec(createIndexes);
    }

    prepareStatements() {
        // Prepared statements for better performance
        this.statements = {
            insertOrUpdateSystem: this.db.prepare(`
                INSERT INTO systems (
                    machine_id, hostname, os_type, os_version,
                    disk_encrypted, os_updated, antivirus_active, sleep_configured,
                    overall_status, issue_count, last_checkin, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(machine_id) DO UPDATE SET
                    hostname = excluded.hostname,
                    os_type = excluded.os_type,
                    os_version = excluded.os_version,
                    disk_encrypted = excluded.disk_encrypted,
                    os_updated = excluded.os_updated,
                    antivirus_active = excluded.antivirus_active,
                    sleep_configured = excluded.sleep_configured,
                    overall_status = excluded.overall_status,
                    issue_count = excluded.issue_count,
                    last_checkin = excluded.last_checkin,
                    updated_at = CURRENT_TIMESTAMP
            `),

            insertHistory: this.db.prepare(`
                INSERT INTO system_history (
                    machine_id, hostname, os_type, os_version,
                    disk_encrypted, os_updated, antivirus_active, sleep_configured,
                    overall_status, issue_count, check_details, checkin_time
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `),

            getSystemById: this.db.prepare(`
                SELECT * FROM systems WHERE machine_id = ?
            `),

            getAllSystems: this.db.prepare(`
                SELECT * FROM systems ORDER BY last_checkin DESC
            `),

            getSystemsWithIssues: this.db.prepare(`
                SELECT * FROM systems WHERE issue_count > 0 ORDER BY issue_count DESC, last_checkin DESC
            `),

            getSystemsByOS: this.db.prepare(`
                SELECT * FROM systems WHERE os_type = ? ORDER BY last_checkin DESC
            `),

            getSystemHistory: this.db.prepare(`
                SELECT * FROM system_history 
                WHERE machine_id = ? 
                ORDER BY checkin_time DESC 
                LIMIT ?
            `),

            getRecentHistory: this.db.prepare(`
                SELECT sh.*, s.hostname 
                FROM system_history sh
                JOIN systems s ON sh.machine_id = s.machine_id
                ORDER BY sh.checkin_time DESC 
                LIMIT ?
            `),

            getStats: this.db.prepare(`
                SELECT 
                    COUNT(*) as total_systems,
                    COUNT(CASE WHEN issue_count > 0 THEN 1 END) as systems_with_issues,
                    COUNT(CASE WHEN overall_status = 'healthy' THEN 1 END) as healthy_systems,
                    COUNT(CASE WHEN overall_status = 'warning' THEN 1 END) as warning_systems,
                    COUNT(CASE WHEN overall_status = 'critical' THEN 1 END) as critical_systems,
                    MAX(last_checkin) as latest_checkin
                FROM systems
            `),

            deleteOldHistory: this.db.prepare(`
                DELETE FROM system_history 
                WHERE created_at < datetime('now', '-30 days')
            `)
        };
    }

    // Main operations
    async upsertSystem(systemData) {
        try {
            const {
                machineId, hostname, osType, osVersion,
                diskEncrypted, osUpdated, antivirusActive, sleepConfigured,
                overallStatus, issueCount, lastCheckin, checkDetails
            } = systemData;

            // Insert/update main system record
            const result = this.statements.insertOrUpdateSystem.run(
                machineId, hostname, osType, osVersion,
                diskEncrypted ? 1 : 0,
                osUpdated ? 1 : 0,
                antivirusActive ? 1 : 0,
                sleepConfigured ? 1 : 0,
                overallStatus || 'unknown',
                issueCount || 0,
                lastCheckin || new Date().toISOString()
            );

            // Insert history record
            this.statements.insertHistory.run(
                machineId, hostname, osType, osVersion,
                diskEncrypted ? 1 : 0,
                osUpdated ? 1 : 0,
                antivirusActive ? 1 : 0,
                sleepConfigured ? 1 : 0,
                overallStatus || 'unknown',
                issueCount || 0,
                JSON.stringify(checkDetails || {}),
                lastCheckin || new Date().toISOString()
            );

            return { success: true, changes: result.changes };
        } catch (error) {
            console.error('Error upserting system:', error);
            throw error;
        }
    }

    async getSystem(machineId) {
        try {
            return this.statements.getSystemById.get(machineId);
        } catch (error) {
            console.error('Error getting system:', error);
            throw error;
        }
    }

    async getAllSystems(filters = {}) {
        try {
            let query = this.statements.getAllSystems;
            let params = [];

            if (filters.hasIssues) {
                query = this.statements.getSystemsWithIssues;
            } else if (filters.osType) {
                query = this.statements.getSystemsByOS;
                params = [filters.osType];
            }

            let systems = query.all(...params);

            // Apply additional filters
            if (filters.limit) {
                systems = systems.slice(0, parseInt(filters.limit));
            }

            // Convert boolean integers back to booleans
            systems = systems.map(system => ({
                ...system,
                disk_encrypted: Boolean(system.disk_encrypted),
                os_updated: Boolean(system.os_updated),
                antivirus_active: Boolean(system.antivirus_active),
                sleep_configured: Boolean(system.sleep_configured)
            }));

            return systems;
        } catch (error) {
            console.error('Error getting all systems:', error);
            throw error;
        }
    }

    async getSystemHistory(machineId, limit = 50) {
        try {
            const history = this.statements.getSystemHistory.all(machineId, limit);
            
            return history.map(record => ({
                ...record,
                disk_encrypted: Boolean(record.disk_encrypted),
                os_updated: Boolean(record.os_updated),
                antivirus_active: Boolean(record.antivirus_active),
                sleep_configured: Boolean(record.sleep_configured),
                check_details: record.check_details ? JSON.parse(record.check_details) : null
            }));
        } catch (error) {
            console.error('Error getting system history:', error);
            throw error;
        }
    }

    async getRecentActivity(limit = 100) {
        try {
            const activity = this.statements.getRecentHistory.all(limit);
            
            return activity.map(record => ({
                ...record,
                disk_encrypted: Boolean(record.disk_encrypted),
                os_updated: Boolean(record.os_updated),
                antivirus_active: Boolean(record.antivirus_active),
                sleep_configured: Boolean(record.sleep_configured),
                check_details: record.check_details ? JSON.parse(record.check_details) : null
            }));
        } catch (error) {
            console.error('Error getting recent activity:', error);
            throw error;
        }
    }

    async getStats() {
        try {
            return this.statements.getStats.get();
        } catch (error) {
            console.error('Error getting stats:', error);
            throw error;
        }
    }

    async cleanup() {
        try {
            const result = this.statements.deleteOldHistory.run();
            console.log(`Cleaned up ${result.changes} old history records`);
            return result.changes;
        } catch (error) {
            console.error('Error during cleanup:', error);
            throw error;
        }
    }

    close() {
        if (this.db) {
            this.db.close();
            console.log('Database connection closed');
        }
    }

    // Health check
    isHealthy() {
        try {
            const result = this.db.prepare('SELECT 1').get();
            return result !== undefined;
        } catch (error) {
            return false;
        }
    }
}

module.exports = SystemMonitorDB;