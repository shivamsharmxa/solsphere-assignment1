#!/usr/bin/env node

// Script to populate test data for dashboard UI testing
const axios = require('axios');
const API_BASE = 'http://localhost:3001/api';

const mockSystems = [
    {
        machineId: 'mac-workstation-001',
        hostname: 'MacBook-Pro-M2',
        osType: 'Darwin',
        osVersion: 'macOS 14.2.1',
        diskEncrypted: true,
        osUpdated: true,
        antivirusActive: true,
        sleepConfigured: true,
        overallStatus: 'healthy',
        issueCount: 0
    },
    {
        machineId: 'windows-desktop-002',
        hostname: 'WIN-DESKTOP-PC',
        osType: 'Windows_NT',
        osVersion: 'Windows 11 Pro 22H2',
        diskEncrypted: true,
        osUpdated: false,
        antivirusActive: true,
        sleepConfigured: true,
        overallStatus: 'warning',
        issueCount: 1
    },
    {
        machineId: 'linux-server-003',
        hostname: 'ubuntu-server-01',
        osType: 'Linux',
        osVersion: 'Ubuntu 22.04.3 LTS',
        diskEncrypted: false,
        osUpdated: true,
        antivirusActive: false,
        sleepConfigured: true,
        overallStatus: 'critical',
        issueCount: 2
    },
    {
        machineId: 'mac-mini-004',
        hostname: 'Mac-Mini-Studio',
        osType: 'Darwin',
        osVersion: 'macOS 13.6.3',
        diskEncrypted: true,
        osUpdated: false,
        antivirusActive: true,
        sleepConfigured: false,
        overallStatus: 'warning',
        issueCount: 2
    },
    {
        machineId: 'windows-laptop-005',
        hostname: 'LAPTOP-SURFACE',
        osType: 'Windows_NT',
        osVersion: 'Windows 11 Home 23H2',
        diskEncrypted: false,
        osUpdated: true,
        antivirusActive: false,
        sleepConfigured: true,
        overallStatus: 'critical',
        issueCount: 2
    },
    {
        machineId: 'linux-workstation-006',
        hostname: 'fedora-workstation',
        osType: 'Linux',
        osVersion: 'Fedora 39',
        diskEncrypted: true,
        osUpdated: true,
        antivirusActive: true,
        sleepConfigured: true,
        overallStatus: 'healthy',
        issueCount: 0
    },
    {
        machineId: 'mac-imac-007',
        hostname: 'iMac-27-Design',
        osType: 'Darwin',
        osVersion: 'macOS 14.3',
        diskEncrypted: true,
        osUpdated: true,
        antivirusActive: true,
        sleepConfigured: true,
        overallStatus: 'healthy',
        issueCount: 0
    },
    {
        machineId: 'windows-server-008',
        hostname: 'WIN-SERVER-2022',
        osType: 'Windows_NT',
        osVersion: 'Windows Server 2022',
        diskEncrypted: true,
        osUpdated: false,
        antivirusActive: true,
        sleepConfigured: false,
        overallStatus: 'warning',
        issueCount: 2
    }
];

async function populateTestData() {
    console.log('🚀 Populating dashboard with test data...\n');

    try {
        // Check if backend is running
        const healthResponse = await axios.get('http://localhost:3001/health');
        console.log('✅ Backend is running:', healthResponse.data.status);

        // Send each mock system
        for (let i = 0; i < mockSystems.length; i++) {
            const system = mockSystems[i];
            
            console.log(`📤 Sending system ${i + 1}/${mockSystems.length}: ${system.hostname}`);
            
            const response = await axios.post(`${API_BASE}/systems`, {
                ...system,
                checkDetails: {
                    diskEncrypted: { 
                        status: system.diskEncrypted, 
                        details: system.diskEncrypted ? 'Encryption enabled' : 'Encryption disabled' 
                    },
                    osUpdated: { 
                        status: system.osUpdated, 
                        details: system.osUpdated ? 'System up to date' : 'Updates available' 
                    },
                    antivirusActive: { 
                        status: system.antivirusActive, 
                        details: system.antivirusActive ? 'Antivirus active' : 'No antivirus detected' 
                    },
                    sleepConfigured: { 
                        status: system.sleepConfigured, 
                        details: system.sleepConfigured ? 'Sleep settings configured' : 'Sleep settings need attention' 
                    }
                }
            });

            if (response.data.success) {
                console.log(`   ✅ ${system.hostname} (${system.overallStatus})`);
            } else {
                console.log(`   ❌ Failed to send ${system.hostname}`);
            }

            // Small delay to make it look more realistic
            await new Promise(resolve => setTimeout(resolve, 200));
        }

        console.log('\n🎉 Test data population complete!');
        console.log('\n📊 Summary:');
        console.log(`   • Total systems: ${mockSystems.length}`);
        console.log(`   • Healthy: ${mockSystems.filter(s => s.overallStatus === 'healthy').length}`);
        console.log(`   • Warning: ${mockSystems.filter(s => s.overallStatus === 'warning').length}`);
        console.log(`   • Critical: ${mockSystems.filter(s => s.overallStatus === 'critical').length}`);
        
        console.log('\n🎯 Now you can test the dashboard:');
        console.log('   1. Open http://localhost:5173 (if dashboard is running)');
        console.log('   2. You should see all 8 test systems');
        console.log('   3. Try filtering by OS, status, and search');
        console.log('   4. Check the statistics panel shows correct percentages');

    } catch (error) {
        console.error('❌ Error populating test data:', error.message);
        
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Make sure the backend server is running:');
            console.log('   cd backend && PORT=3001 npm start');
        }
    }
}

populateTestData();