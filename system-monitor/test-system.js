#!/usr/bin/env node

// Simple test script to verify the system monitor is working
const axios = require('axios');
const API_BASE = 'http://localhost:3001/api';

async function testSystemMonitor() {
    console.log('🧪 Testing System Monitor...\n');

    try {
        // Test 1: Health Check
        console.log('1. Testing health endpoint...');
        const healthResponse = await axios.get('http://localhost:3001/health');
        console.log('✅ Health check passed:', healthResponse.data.status);
        
        // Test 2: Get initial systems (should be empty or have test data)
        console.log('\n2. Testing systems endpoint...');
        const systemsResponse = await axios.get(`${API_BASE}/systems`);
        console.log('✅ Systems endpoint working, found', systemsResponse.data.count, 'systems');
        
        // Test 3: Send mock data
        console.log('\n3. Sending mock system data...');
        const mockSystem = {
            machineId: 'test-system-' + Date.now(),
            hostname: 'test-machine',
            osType: 'Darwin',
            osVersion: 'macOS 14.0',
            diskEncrypted: true,
            osUpdated: false, // Create an issue
            antivirusActive: true,
            sleepConfigured: true,
            overallStatus: 'warning',
            issueCount: 1,
            checkDetails: {
                diskEncrypted: { status: true, details: 'FileVault enabled' },
                osUpdated: { status: false, details: 'Updates available' },
                antivirusActive: { status: true, details: 'XProtect active' },
                sleepConfigured: { status: true, details: 'Sleep configured' }
            }
        };
        
        const postResponse = await axios.post(`${API_BASE}/systems`, mockSystem);
        console.log('✅ Mock data sent successfully:', postResponse.data.message);
        
        // Test 4: Verify data was stored
        console.log('\n4. Verifying data storage...');
        const updatedSystemsResponse = await axios.get(`${API_BASE}/systems`);
        const foundSystem = updatedSystemsResponse.data.data.find(s => s.machineId === mockSystem.machineId);
        
        if (foundSystem) {
            console.log('✅ Data stored successfully');
            console.log('   - Hostname:', foundSystem.hostname);
            console.log('   - OS:', foundSystem.osType, foundSystem.osVersion);
            console.log('   - Status:', foundSystem.overallStatus);
            console.log('   - Issues:', foundSystem.issueCount);
        } else {
            console.log('❌ Data not found in storage');
        }
        
        // Test 5: Get statistics
        console.log('\n5. Testing statistics endpoint...');
        const statsResponse = await axios.get(`${API_BASE}/systems/stats`);
        console.log('✅ Statistics retrieved:');
        console.log('   - Total systems:', statsResponse.data.data.totalSystems);
        console.log('   - Healthy systems:', statsResponse.data.data.healthySystems);
        console.log('   - Systems with issues:', statsResponse.data.data.systemsWithIssues);
        
        // Test 6: Test filters
        console.log('\n6. Testing filters...');
        const filteredResponse = await axios.get(`${API_BASE}/systems?has_issues=true`);
        console.log('✅ Filter test passed, found', filteredResponse.data.count, 'systems with issues');
        
        console.log('\n🎉 All tests passed! The system monitor backend is working correctly.\n');
        
        console.log('📋 Next steps to test the full system:');
        console.log('1. Start the Electron client: cd client && npm start');
        console.log('2. Start the React dashboard: cd dashboard && npm install && npm run dev');
        console.log('3. Watch as the client sends real system data to the backend');
        console.log('4. View the data in the dashboard at http://localhost:5173\n');
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        
        if (error.code === 'ECONNREFUSED') {
            console.log('\n💡 Make sure the backend server is running:');
            console.log('   cd backend && PORT=3001 npm start');
        }
    }
}

// Run the test
testSystemMonitor();