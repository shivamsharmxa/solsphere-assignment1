const { ipcRenderer } = require('electron');
const axios = require('axios');

class SystemMonitorUI {
    constructor() {
        this.systemChecker = new SystemChecker();
        this.lastResults = null;
        this.isChecking = false;
        this.serverUrl = 'http://localhost:3001';
        this.machineId = null;
        this.systemInfo = null;
        
        this.init();
    }

    async init() {
        await this.loadSystemInfo();
        this.setupEventListeners();
        this.startInitialCheck();
    }

    async loadSystemInfo() {
        try {
            this.machineId = await ipcRenderer.invoke('get-machine-id');
            this.systemInfo = await ipcRenderer.invoke('get-system-info');
            
            this.updateSystemInfoDisplay();
        } catch (error) {
            console.error('Error loading system info:', error);
            this.showToast('Error loading system information', 'error');
        }
    }

    updateSystemInfoDisplay() {
        if (!this.systemInfo) return;

        document.getElementById('hostname').textContent = this.systemInfo.hostname;
        document.getElementById('machineId').textContent = this.machineId || 'Unknown';
        
        const osInfo = `${this.systemInfo.type} ${this.systemInfo.release} (${this.systemInfo.arch})`;
        document.getElementById('osInfo').textContent = osInfo;
    }

    setupEventListeners() {
        // Refresh button
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.runSystemCheck();
        });

        // Settings toggle
        document.getElementById('toggleSettings').addEventListener('click', () => {
            const settingsContent = document.getElementById('settingsContent');
            const isVisible = settingsContent.style.display !== 'none';
            settingsContent.style.display = isVisible ? 'none' : 'block';
        });

        // Settings change handlers
        document.getElementById('serverUrl').addEventListener('change', (e) => {
            this.serverUrl = e.target.value;
        });

        // IPC listeners
        ipcRenderer.on('run-system-check', () => {
            this.runSystemCheck();
        });

        // Auto-refresh every 5 minutes for UI updates
        setInterval(() => {
            if (this.lastResults) {
                this.updateLastCheckinTime();
            }
        }, 60000); // Update every minute
    }

    async startInitialCheck() {
        // Show loading state
        this.setCheckingState(true);
        
        // Wait a moment for UI to settle
        setTimeout(() => {
            this.runSystemCheck();
        }, 1000);
    }

    async runSystemCheck() {
        if (this.isChecking) return;

        this.setCheckingState(true);
        
        try {
            const results = await this.systemChecker.runAllChecks();
            this.lastResults = results;
            
            this.updateUI(results);
            await this.sendToServer(results);
            
            this.showToast('System check completed', 'success');
            
        } catch (error) {
            console.error('Error running system check:', error);
            this.showToast('Error running system check', 'error');
        } finally {
            this.setCheckingState(false);
        }
    }

    setCheckingState(isChecking) {
        this.isChecking = isChecking;
        
        const refreshBtn = document.getElementById('refreshBtn');
        const refreshIcon = refreshBtn.querySelector('.btn-icon');
        
        if (isChecking) {
            refreshBtn.disabled = true;
            refreshIcon.style.animation = 'spin 1s linear infinite';
            this.setAllChecksLoading();
        } else {
            refreshBtn.disabled = false;
            refreshIcon.style.animation = '';
        }
    }

    setAllChecksLoading() {
        const checks = ['diskEncryption', 'osUpdates', 'antivirus', 'sleepSettings'];
        
        checks.forEach(checkName => {
            const statusElement = document.getElementById(`${checkName}Status`);
            const detailsElement = document.getElementById(`${checkName}Details`);
            
            statusElement.innerHTML = '<div class="loading-spinner"></div>';
            detailsElement.textContent = 'Checking...';
        });

        // Update overall status
        document.getElementById('overallStatus').innerHTML = 
            '<span class="status-badge status-checking">Checking...</span>';
    }

    updateUI(results) {
        this.updateOverallStatus(results);
        this.updateCheckResults(results.checks);
        this.updateLastCheckinTime();
        this.updateConnectionStatus(true);
    }

    updateOverallStatus(results) {
        const statusElement = document.getElementById('overallStatus');
        const statusClass = this.getStatusClass(results.overallStatus);
        const statusText = this.getStatusText(results.overallStatus, results.issueCount);
        
        statusElement.innerHTML = `<span class="status-badge ${statusClass}">${statusText}</span>`;
    }

    updateCheckResults(checks) {
        Object.keys(checks).forEach(checkName => {
            const check = checks[checkName];
            this.updateCheckCard(checkName, check);
        });
    }

    updateCheckCard(checkName, check) {
        const statusElement = document.getElementById(`${checkName}Status`);
        const detailsElement = document.getElementById(`${checkName}Details`);
        const cardElement = document.getElementById(`${checkName}Card`);
        
        // Update status icon
        const statusClass = check.status ? 'status-success' : 'status-error';
        const statusIcon = check.status ? '✅' : '❌';
        statusElement.innerHTML = statusIcon;
        
        // Update details
        detailsElement.textContent = check.details;
        
        // Update card styling
        cardElement.className = `card check-card ${statusClass}`;
        
        // Add warning class if there's an error but not critical
        if (check.error && !check.status) {
            cardElement.classList.add('status-warning');
        }
    }

    updateLastCheckinTime() {
        const lastUpdatedElement = document.getElementById('lastUpdated');
        const now = new Date();
        const timeString = now.toLocaleTimeString();
        lastUpdatedElement.textContent = `Last updated: ${timeString}`;
    }

    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connectionStatus');
        const dot = statusElement.querySelector('.status-dot');
        const text = statusElement.querySelector('span');
        
        if (connected) {
            dot.style.background = '#10b981';
            text.textContent = 'Connected';
        } else {
            dot.style.background = '#ef4444';
            text.textContent = 'Disconnected';
        }
    }

    async sendToServer(results) {
        try {
            const payload = {
                machineId: this.machineId,
                hostname: this.systemInfo?.hostname || 'unknown',
                osType: this.systemInfo?.type || 'unknown',
                osVersion: `${this.systemInfo?.type || 'unknown'} ${this.systemInfo?.release || ''}`,
                diskEncrypted: results.checks.diskEncrypted?.status || false,
                osUpdated: results.checks.osUpdated?.status || false,
                antivirusActive: results.checks.antivirusActive?.status || false,
                sleepConfigured: results.checks.sleepConfigured?.status || false,
                lastCheckin: results.timestamp,
                checkDetails: results.checks
            };

            const response = await axios.post(`${this.serverUrl}/api/systems`, payload, {
                timeout: 10000
            });
            
            console.log('Data sent to server:', response.data);
            this.updateConnectionStatus(true);
            
        } catch (error) {
            console.error('Error sending data to server:', error);
            this.updateConnectionStatus(false);
            
            if (error.code === 'ECONNREFUSED') {
                this.showToast('Cannot connect to server', 'warning');
            } else {
                this.showToast('Error sending data to server', 'error');
            }
        }
    }

    getStatusClass(status) {
        switch (status) {
            case 'healthy':
                return 'status-success';
            case 'warning':
                return 'status-warning';
            case 'critical':
                return 'status-error';
            default:
                return 'status-checking';
        }
    }

    getStatusText(status, issueCount) {
        switch (status) {
            case 'healthy':
                return 'All systems healthy';
            case 'warning':
                return `${issueCount} issue${issueCount !== 1 ? 's' : ''} detected`;
            case 'critical':
                return `${issueCount} critical issues`;
            default:
                return 'Checking...';
        }
    }

    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        toastContainer.appendChild(toast);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'slideInRight 0.3s ease-out reverse';
                setTimeout(() => {
                    toast.remove();
                }, 300);
            }
        }, 5000);
        
        // Allow manual dismissal
        toast.addEventListener('click', () => {
            toast.remove();
        });
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.systemMonitorUI = new SystemMonitorUI();
});