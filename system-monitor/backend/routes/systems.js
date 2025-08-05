const express = require('express');
const router = express.Router();

// Create routes factory function that takes database instance
function createSystemRoutes(db) {
    
    // GET /api/systems/stats - Get system statistics (MUST be before /:machineId)
    router.get('/stats', async (req, res) => {
        try {
            const stats = await db.getStats();

            res.json({
                success: true,
                data: {
                    totalSystems: stats.total_systems || 0,
                    systemsWithIssues: stats.systems_with_issues || 0,
                    healthySystems: stats.healthy_systems || 0,
                    warningSystems: stats.warning_systems || 0,
                    criticalSystems: stats.critical_systems || 0,
                    latestCheckin: stats.latest_checkin,
                    timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('Error getting stats:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        }
    });

    // GET /api/systems/activity/recent - Get recent activity (MUST be before /:machineId)
    router.get('/activity/recent', async (req, res) => {
        try {
            const limit = parseInt(req.query.limit) || 100;
            const activity = await db.getRecentActivity(limit);

            res.json({
                success: true,
                data: activity,
                count: activity.length
            });

        } catch (error) {
            console.error('Error getting recent activity:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        }
    });
    
    // POST /api/systems - Submit system data
    router.post('/', async (req, res) => {
        try {
            const {
                machineId,
                hostname,
                osType,
                osVersion,
                diskEncrypted,
                osUpdated,
                antivirusActive,
                sleepConfigured,
                lastCheckin,
                overallStatus,
                issueCount,
                checkDetails
            } = req.body;

            // Validate required fields
            if (!machineId) {
                return res.status(400).json({
                    success: false,
                    error: 'machineId is required'
                });
            }

            // Prepare system data
            const systemData = {
                machineId,
                hostname: hostname || 'unknown',
                osType: osType || 'unknown',
                osVersion: osVersion || 'unknown',
                diskEncrypted: Boolean(diskEncrypted),
                osUpdated: Boolean(osUpdated),
                antivirusActive: Boolean(antivirusActive),
                sleepConfigured: Boolean(sleepConfigured),
                lastCheckin: lastCheckin || new Date().toISOString(),
                overallStatus: overallStatus || 'unknown',
                issueCount: issueCount || 0,
                checkDetails
            };

            const result = await db.upsertSystem(systemData);

            res.json({
                success: true,
                message: 'System data received successfully',
                data: {
                    machineId,
                    changes: result.changes,
                    timestamp: new Date().toISOString()
                }
            });

        } catch (error) {
            console.error('Error handling system data:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        }
    });

    // GET /api/systems - Get all systems
    router.get('/', async (req, res) => {
        try {
            const {
                os_type: osType,
                has_issues: hasIssues,
                limit,
                search
            } = req.query;

            const filters = {};

            if (osType) {
                filters.osType = osType;
            }

            if (hasIssues === 'true') {
                filters.hasIssues = true;
            }

            if (limit && !isNaN(parseInt(limit))) {
                filters.limit = parseInt(limit);
            }

            let systems = await db.getAllSystems(filters);

            // Apply search filter if provided
            if (search) {
                const searchLower = search.toLowerCase();
                systems = systems.filter(system => 
                    system.hostname?.toLowerCase().includes(searchLower) ||
                    system.machine_id?.toLowerCase().includes(searchLower) ||
                    system.os_type?.toLowerCase().includes(searchLower)
                );
            }

            // Transform data for API response
            const transformedSystems = systems.map(system => ({
                machineId: system.machine_id,
                hostname: system.hostname,
                osType: system.os_type,
                osVersion: system.os_version,
                checks: {
                    diskEncrypted: system.disk_encrypted,
                    osUpdated: system.os_updated,
                    antivirusActive: system.antivirus_active,
                    sleepConfigured: system.sleep_configured
                },
                overallStatus: system.overall_status,
                issueCount: system.issue_count,
                lastCheckin: system.last_checkin,
                createdAt: system.created_at,
                updatedAt: system.updated_at,
                hasIssues: system.issue_count > 0
            }));

            res.json({
                success: true,
                data: transformedSystems,
                count: transformedSystems.length,
                filters: filters
            });

        } catch (error) {
            console.error('Error getting systems:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        }
    });

    // GET /api/systems/:machineId - Get specific machine
    router.get('/:machineId', async (req, res) => {
        try {
            const { machineId } = req.params;
            const { include_history } = req.query;

            const system = await db.getSystem(machineId);

            if (!system) {
                return res.status(404).json({
                    success: false,
                    error: 'System not found'
                });
            }

            const transformedSystem = {
                machineId: system.machine_id,
                hostname: system.hostname,
                osType: system.os_type,
                osVersion: system.os_version,
                checks: {
                    diskEncrypted: system.disk_encrypted,
                    osUpdated: system.os_updated,
                    antivirusActive: system.antivirus_active,
                    sleepConfigured: system.sleep_configured
                },
                overallStatus: system.overall_status,
                issueCount: system.issue_count,
                lastCheckin: system.last_checkin,
                createdAt: system.created_at,
                updatedAt: system.updated_at,
                hasIssues: system.issue_count > 0
            };

            // Include history if requested
            if (include_history === 'true') {
                const historyLimit = parseInt(req.query.history_limit) || 20;
                const history = await db.getSystemHistory(machineId, historyLimit);
                transformedSystem.history = history;
            }

            res.json({
                success: true,
                data: transformedSystem
            });

        } catch (error) {
            console.error('Error getting system:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        }
    });


    // GET /api/systems/:machineId/history - Get system history
    router.get('/:machineId/history', async (req, res) => {
        try {
            const { machineId } = req.params;
            const limit = parseInt(req.query.limit) || 50;

            const history = await db.getSystemHistory(machineId, limit);

            res.json({
                success: true,
                data: history,
                count: history.length,
                machineId
            });

        } catch (error) {
            console.error('Error getting system history:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        }
    });


    // DELETE /api/systems/:machineId - Delete system (optional)
    router.delete('/:machineId', async (req, res) => {
        try {
            const { machineId } = req.params;

            // Note: This would require implementing delete methods in the database class
            // For now, return a not implemented response
            res.status(501).json({
                success: false,
                error: 'Delete operation not implemented'
            });

        } catch (error) {
            console.error('Error deleting system:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
                message: error.message
            });
        }
    });

    return router;
}

module.exports = createSystemRoutes;