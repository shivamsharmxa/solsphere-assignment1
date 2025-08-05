const SystemChecker = require('./system-checker');
const axios = require('axios');
const cron = require('node-cron');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');

class SystemMonitorDaemon {
    constructor(options = {}) {
        this.systemChecker = new SystemChecker();
        this.serverUrl = options.serverUrl || 'http://localhost:3001';
        this.checkInterval = options.checkInterval || '*/30 * * * *'; // Every 30 minutes
        this.dataFile = path.join(os.homedir(), '.system-monitor-cache.json');
        this.machineId = null;
        this.lastResults = null;
        this.isRunning = false;
        this.cronJob = null;
    }

    async start() {
        if (this.isRunning) {
            console.log('Daemon is already running');
            return;
        }

        console.log('Starting System Monitor Daemon...');
        
        try {
            await this.initialize();
            this.scheduleChecks();
            this.isRunning = true;
            
            console.log(`Daemon started successfully. Next check scheduled for: ${this.getNextRunTime()}`);
            
            // Run initial check
            await this.runCheck();
            
        } catch (error) {
            console.error('Failed to start daemon:', error);
            throw error;
        }
    }

    async stop() {
        if (!this.isRunning) {
            console.log('Daemon is not running');
            return;
        }

        console.log('Stopping System Monitor Daemon...');
        
        if (this.cronJob) {
            this.cronJob.stop();
            this.cronJob = null;
        }
        
        this.isRunning = false;
        console.log('Daemon stopped successfully');
    }

    async initialize() {
        // Generate or load machine ID
        await this.loadMachineId();
        
        // Load cached results
        await this.loadCachedResults();
        
        console.log(`Initialized daemon for machine: ${this.machineId}`);
    }

    async loadMachineId() {
        try {
            const networkInterfaces = os.networkInterfaces();
            let macAddress = '';
            
            // Find first non-internal MAC address
            for (const interfaceName in networkInterfaces) {
                const interfaces = networkInterfaces[interfaceName];
                for (const interface of interfaces) {
                    if (!interface.internal && interface.mac && interface.mac !== '00:00:00:00:00:00') {
                        macAddress = interface.mac;
                        break;
                    }
                }
                if (macAddress) break;
            }
            
            // Generate machine ID from MAC address or hostname
            const source = macAddress || os.hostname();
            this.machineId = crypto.createHash('sha256').update(source).digest('hex').substring(0, 16);
            
        } catch (error) {
            console.error('Error generating machine ID:', error);
            this.machineId = crypto.randomBytes(8).toString('hex');
        }
    }

    async loadCachedResults() {
        try {
            const data = await fs.readFile(this.dataFile, 'utf8');
            const cached = JSON.parse(data);
            
            if (cached.machineId === this.machineId) {
                this.lastResults = cached.lastResults;
                console.log('Loaded cached results from:', cached.timestamp);
            }
        } catch (error) {
            // File doesn't exist or is invalid, start fresh
            console.log('No valid cache found, starting fresh');
        }
    }

    async saveCachedResults(results) {
        try {
            const cacheData = {
                machineId: this.machineId,
                timestamp: new Date().toISOString(),
                lastResults: results
            };
            
            await fs.writeFile(this.dataFile, JSON.stringify(cacheData, null, 2));
        } catch (error) {
            console.error('Error saving cache:', error);
        }
    }

    scheduleChecks() {
        this.cronJob = cron.schedule(this.checkInterval, async () => {
            await this.runCheck();
        }, {
            scheduled: false,
            timezone: 'America/New_York'
        });
        
        this.cronJob.start();
    }

    async runCheck() {
        console.log('Running system check...');
        
        try {
            const results = await this.systemChecker.runAllChecks();
            
            // Check if there are any changes
            const hasChanges = this.systemChecker.hasChanges(this.lastResults, results);
            
            if (hasChanges) {
                console.log('Changes detected, sending to server...');
                await this.sendToServer(results);
                
                // Save results to cache
                this.lastResults = results;
                await this.saveCachedResults(results);
                
                // Log significant changes
                this.logChanges(results);
            } else {
                console.log('No changes detected, skipping server update');
            }
            
        } catch (error) {
            console.error('Error during system check:', error);
        }
    }

    async sendToServer(results) {
        try {
            const payload = {
                machineId: this.machineId,
                hostname: os.hostname(),
                osType: os.type(),
                osVersion: `${os.type()} ${os.release()}`,
                diskEncrypted: results.checks.diskEncrypted?.status || false,
                osUpdated: results.checks.osUpdated?.status || false,
                antivirusActive: results.checks.antivirusActive?.status || false,
                sleepConfigured: results.checks.sleepConfigured?.status || false,
                lastCheckin: results.timestamp,
                overallStatus: results.overallStatus,
                issueCount: results.issueCount,
                checkDetails: results.checks
            };

            const response = await axios.post(`${this.serverUrl}/api/systems`, payload, {
                timeout: 15000,
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'SystemMonitor-Daemon/1.0'
                }
            });
            
            console.log('Successfully sent data to server:', response.status);
            
        } catch (error) {
            if (error.code === 'ECONNREFUSED') {
                console.error('Cannot connect to server - is it running?');
            } else if (error.code === 'ENOTFOUND') {
                console.error('Server not found - check URL configuration');
            } else {
                console.error('Error sending data to server:', error.message);
            }
            
            // Don't throw - continue running even if server is down
        }
    }

    logChanges(results) {
        if (!this.lastResults) {
            console.log('Initial system check completed');
            return;
        }

        const changes = [];
        
        Object.keys(results.checks).forEach(checkName => {
            const oldCheck = this.lastResults.checks[checkName];
            const newCheck = results.checks[checkName];
            
            if (oldCheck && oldCheck.status !== newCheck.status) {
                const status = newCheck.status ? 'FIXED' : 'ISSUE';
                changes.push(`${checkName}: ${status}`);
            }
        });

        if (changes.length > 0) {
            console.log('System changes detected:');
            changes.forEach(change => console.log(`  - ${change}`));
        }
    }

    getNextRunTime() {
        if (!this.cronJob) return 'Not scheduled';
        
        try {
            const nextRun = this.cronJob.nextDates().toDate();
            return nextRun.toLocaleString();
        } catch (error) {
            return 'Unknown';
        }
    }

    getStatus() {
        return {
            isRunning: this.isRunning,
            machineId: this.machineId,
            serverUrl: this.serverUrl,
            checkInterval: this.checkInterval,
            nextRunTime: this.getNextRunTime(),
            lastResults: this.lastResults,
            hasCache: !!this.lastResults
        };
    }

    updateSettings(settings) {
        if (settings.serverUrl) {
            this.serverUrl = settings.serverUrl;
        }
        
        if (settings.checkInterval && settings.checkInterval !== this.checkInterval) {
            this.checkInterval = settings.checkInterval;
            
            // Restart cron job with new interval
            if (this.cronJob) {
                this.cronJob.stop();
                this.scheduleChecks();
            }
        }
        
        console.log('Daemon settings updated:', settings);
    }
}

// CLI interface
if (require.main === module) {
    const daemon = new SystemMonitorDaemon();
    
    // Handle command line arguments
    const args = process.argv.slice(2);
    const command = args[0];
    
    switch (command) {
        case 'start':
            daemon.start().catch(console.error);
            break;
            
        case 'stop':
            daemon.stop().catch(console.error);
            process.exit(0);
            break;
            
        case 'status':
            console.log(JSON.stringify(daemon.getStatus(), null, 2));
            process.exit(0);
            break;
            
        case 'check':
            daemon.initialize().then(() => daemon.runCheck()).catch(console.error);
            break;
            
        default:
            console.log('Usage: node daemon.js [start|stop|status|check]');
            console.log('  start  - Start the daemon');
            console.log('  stop   - Stop the daemon');
            console.log('  status - Show daemon status');
            console.log('  check  - Run a one-time check');
            process.exit(1);
    }
    
    // Handle graceful shutdown
    process.on('SIGINT', async () => {
        console.log('\nReceived SIGINT, shutting down gracefully...');
        await daemon.stop();
        process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
        console.log('\nReceived SIGTERM, shutting down gracefully...');
        await daemon.stop();
        process.exit(0);
    });
}

module.exports = SystemMonitorDaemon;