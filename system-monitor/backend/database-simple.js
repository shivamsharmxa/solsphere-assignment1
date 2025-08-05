const sqlite3 = require('sqlite3').verbose();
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
        return new Promise((resolve, reject) => {
            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    console.error('Error opening database:', err);
                    reject(err);
                } else {
                    console.log('Database initialized successfully at:', this.dbPath);
                    this.createTables().then(resolve).catch(reject);
                }
            });
        });
    }

    createTables() {
        return new Promise((resolve, reject) => {
            const createSystemsTable = `
                CREATE TABLE IF NOT EXISTS systems (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    machine_id TEXT NOT NULL UNIQUE,
                    hostname TEXT,
                    os_type TEXT,
                    os_version TEXT,
                    disk_encrypted INTEGER DEFAULT 0,
                    os_updated INTEGER DEFAULT 0,
                    antivirus_active INTEGER DEFAULT 0,
                    sleep_configured INTEGER DEFAULT 0,
                    overall_status TEXT DEFAULT 'unknown',
                    issue_count INTEGER DEFAULT 0,
                    last_checkin DATETIME,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            const createHistoryTable = `
                CREATE TABLE IF NOT EXISTS system_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    machine_id TEXT NOT NULL,
                    hostname TEXT,
                    os_type TEXT,
                    os_version TEXT,
                    disk_encrypted INTEGER DEFAULT 0,
                    os_updated INTEGER DEFAULT 0,
                    antivirus_active INTEGER DEFAULT 0,
                    sleep_configured INTEGER DEFAULT 0,
                    overall_status TEXT DEFAULT 'unknown',
                    issue_count INTEGER DEFAULT 0,
                    check_details TEXT,
                    checkin_time DATETIME,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            const createIndexes = `
                CREATE INDEX IF NOT EXISTS idx_machine_id ON systems(machine_id);
                CREATE INDEX IF NOT EXISTS idx_last_checkin ON systems(last_checkin);
                CREATE INDEX IF NOT EXISTS idx_overall_status ON systems(overall_status);
                CREATE INDEX IF NOT EXISTS idx_history_machine_id ON system_history(machine_id);
                CREATE INDEX IF NOT EXISTS idx_history_checkin_time ON system_history(checkin_time);
            `;

            this.db.exec(createSystemsTable, (err) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                this.db.exec(createHistoryTable, (err) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    
                    this.db.exec(createIndexes, (err) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve();
                        }
                    });
                });
            });
        });
    }

    async upsertSystem(systemData) {
        return new Promise((resolve, reject) => {
            const {
                machineId, hostname, osType, osVersion,
                diskEncrypted, osUpdated, antivirusActive, sleepConfigured,
                overallStatus, issueCount, lastCheckin, checkDetails
            } = systemData;

            const upsertQuery = `
                INSERT OR REPLACE INTO systems (
                    machine_id, hostname, os_type, os_version,
                    disk_encrypted, os_updated, antivirus_active, sleep_configured,
                    overall_status, issue_count, last_checkin, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            `;

            this.db.run(upsertQuery, [
                machineId, hostname, osType, osVersion,
                diskEncrypted ? 1 : 0,
                osUpdated ? 1 : 0,
                antivirusActive ? 1 : 0,
                sleepConfigured ? 1 : 0,
                overallStatus || 'unknown',
                issueCount || 0,
                lastCheckin || new Date().toISOString()
            ], function(err) {
                if (err) {
                    reject(err);
                    return;
                }

                // Insert history record
                const historyQuery = `
                    INSERT INTO system_history (
                        machine_id, hostname, os_type, os_version,
                        disk_encrypted, os_updated, antivirus_active, sleep_configured,
                        overall_status, issue_count, check_details, checkin_time
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `;

                this.db.run(historyQuery, [
                    machineId, hostname, osType, osVersion,
                    diskEncrypted ? 1 : 0,
                    osUpdated ? 1 : 0,
                    antivirusActive ? 1 : 0,
                    sleepConfigured ? 1 : 0,
                    overallStatus || 'unknown',
                    issueCount || 0,
                    JSON.stringify(checkDetails || {}),
                    lastCheckin || new Date().toISOString()
                ], (historyErr) => {
                    if (historyErr) {
                        console.warn('Failed to insert history record:', historyErr);
                    }
                    resolve({ success: true, changes: this.changes });
                });
            });
        });
    }

    async getSystem(machineId) {
        return new Promise((resolve, reject) => {
            this.db.get('SELECT * FROM systems WHERE machine_id = ?', [machineId], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    async getAllSystems(filters = {}) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM systems ORDER BY last_checkin DESC';
            let params = [];

            if (filters.hasIssues) {
                query = 'SELECT * FROM systems WHERE issue_count > 0 ORDER BY issue_count DESC, last_checkin DESC';
            } else if (filters.osType) {
                query = 'SELECT * FROM systems WHERE os_type = ? ORDER BY last_checkin DESC';
                params = [filters.osType];
            }

            if (filters.limit) {
                query += ' LIMIT ?';
                params.push(parseInt(filters.limit));
            }

            this.db.all(query, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    // Convert boolean integers back to booleans
                    const systems = rows.map(system => ({
                        ...system,
                        disk_encrypted: Boolean(system.disk_encrypted),
                        os_updated: Boolean(system.os_updated),
                        antivirus_active: Boolean(system.antivirus_active),
                        sleep_configured: Boolean(system.sleep_configured)
                    }));
                    resolve(systems);
                }
            });
        });
    }

    async getSystemHistory(machineId, limit = 50) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT * FROM system_history 
                WHERE machine_id = ? 
                ORDER BY checkin_time DESC 
                LIMIT ?
            `;

            this.db.all(query, [machineId, limit], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const history = rows.map(record => ({
                        ...record,
                        disk_encrypted: Boolean(record.disk_encrypted),
                        os_updated: Boolean(record.os_updated),
                        antivirus_active: Boolean(record.antivirus_active),
                        sleep_configured: Boolean(record.sleep_configured),
                        check_details: record.check_details ? JSON.parse(record.check_details) : null
                    }));
                    resolve(history);
                }
            });
        });
    }

    async getRecentActivity(limit = 100) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT sh.*, s.hostname 
                FROM system_history sh
                JOIN systems s ON sh.machine_id = s.machine_id
                ORDER BY sh.checkin_time DESC 
                LIMIT ?
            `;

            this.db.all(query, [limit], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const activity = rows.map(record => ({
                        ...record,
                        disk_encrypted: Boolean(record.disk_encrypted),
                        os_updated: Boolean(record.os_updated),
                        antivirus_active: Boolean(record.antivirus_active),
                        sleep_configured: Boolean(record.sleep_configured),
                        check_details: record.check_details ? JSON.parse(record.check_details) : null
                    }));
                    resolve(activity);
                }
            });
        });
    }

    async getStats() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as total_systems,
                    COUNT(CASE WHEN issue_count > 0 THEN 1 END) as systems_with_issues,
                    COUNT(CASE WHEN overall_status = 'healthy' THEN 1 END) as healthy_systems,
                    COUNT(CASE WHEN overall_status = 'warning' THEN 1 END) as warning_systems,
                    COUNT(CASE WHEN overall_status = 'critical' THEN 1 END) as critical_systems,
                    MAX(last_checkin) as latest_checkin
                FROM systems
            `;

            this.db.get(query, [], (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row);
                }
            });
        });
    }

    async cleanup() {
        return new Promise((resolve, reject) => {
            const query = `
                DELETE FROM system_history 
                WHERE created_at < datetime('now', '-30 days')
            `;

            this.db.run(query, [], function(err) {
                if (err) {
                    reject(err);
                } else {
                    console.log(`Cleaned up ${this.changes} old history records`);
                    resolve(this.changes);
                }
            });
        });
    }

    close() {
        if (this.db) {
            this.db.close((err) => {
                if (err) {
                    console.error('Error closing database:', err);
                } else {
                    console.log('Database connection closed');
                }
            });
        }
    }

    isHealthy() {
        return new Promise((resolve) => {
            if (!this.db) {
                resolve(false);
                return;
            }
            
            this.db.get('SELECT 1', [], (err, row) => {
                resolve(!err && row !== undefined);
            });
        });
    }
}

module.exports = SystemMonitorDB;