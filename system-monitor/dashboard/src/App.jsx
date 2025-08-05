import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { Monitor, Wifi, WifiOff, Settings, Bell } from "lucide-react";

import SystemCard from "./components/SystemCard";
import StatusBadge from "./components/StatusBadge";
import FilterBar from "./components/FilterBar";
import StatsPanel from "./components/StatsPanel";

const API_BASE_URL = "http://localhost:3001/api";

function App() {
  // State management
  const [systems, setSystems] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [error, setError] = useState(null);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [osFilter, setOsFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Auto-refresh state
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30); // seconds

  // Fetch systems data
  const fetchSystems = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/systems`, {
        timeout: 10000,
      });

      if (response.data.success) {
        setSystems(response.data.data || []);
        setIsConnected(true);
        setError(null);
      } else {
        throw new Error(response.data.error || "Failed to fetch systems");
      }
    } catch (err) {
      console.error("Error fetching systems:", err);
      setError(err.message);
      setIsConnected(false);
    }
  }, []);

  // Fetch statistics
  const fetchStats = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/systems/stats`, {
        timeout: 10000,
      });

      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
      // Don't set error for stats failure, just log it
    }
  }, []);

  // Combined data fetch
  const fetchData = useCallback(async () => {
    setIsLoading(true);

    try {
      await Promise.all([fetchSystems(), fetchStats()]);
      setLastUpdate(new Date());
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [fetchSystems, fetchStats]);

  // Filter systems based on current filters
  const filteredSystems = systems.filter((system) => {
    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        system.hostname?.toLowerCase().includes(term) ||
        system.machineId?.toLowerCase().includes(term) ||
        system.osType?.toLowerCase().includes(term);

      if (!matchesSearch) return false;
    }

    // OS filter
    if (osFilter !== "all") {
      const osMatch = system.osType
        ?.toLowerCase()
        .includes(osFilter.toLowerCase());
      if (!osMatch) return false;
    }

    // Status filter
    if (statusFilter !== "all") {
      switch (statusFilter) {
        case "healthy":
          if (system.issueCount > 0) return false;
          break;
        case "issues":
          if (system.issueCount === 0) return false;
          break;
        case "critical":
          if (system.issueCount <= 2) return false;
          break;
      }
    }

    return true;
  });

  // Initial data load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchData();
    }, refreshInterval * 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, fetchData]);

  // Render loading state
  if (isLoading && systems.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="relative">
                <div className="animate-spin w-16 h-16 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full mx-auto mb-6"></div>
                <div className="absolute inset-0 w-16 h-16 border-4 border-blue-500/20 border-r-blue-500 rounded-full mx-auto animate-spin animation-delay-75"></div>
              </div>
              <h2 className="text-2xl font-bold text-slate-200 mb-3">
                Loading Dashboard
              </h2>
              <p className="text-slate-400 text-lg">
                Connecting to system monitor...
              </p>
              <div className="mt-4 flex justify-center">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce animation-delay-100"></div>
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce animation-delay-200"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="glass border-b border-slate-700/50 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo and Title */}
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-500 shadow-lg">
                <Monitor className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gradient">
                  System Monitor
                </h1>
                <p className="text-slate-400 text-sm">
                  Real-time system health dashboard
                </p>
              </div>
            </div>

            {/* Status and Controls */}
            <div className="flex items-center gap-4">
              {/* Connection Status */}
              <div className="flex items-center gap-2">
                {isConnected ? (
                  <Wifi className="w-5 h-5 text-emerald-400" />
                ) : (
                  <WifiOff className="w-5 h-5 text-red-400" />
                )}
                <StatusBadge status={isConnected ? "healthy" : "error"}>
                  {isConnected ? "Connected" : "Disconnected"}
                </StatusBadge>
              </div>

              {/* Auto-refresh Toggle */}
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
                  />
                  Auto-refresh
                </label>
              </div>

              {/* Settings Button */}
              <button className="btn btn-secondary">
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Error Display */}
        {error && (
          <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 mb-6 animate-fade-in">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-red-400" />
              <div>
                <h3 className="text-red-400 font-medium">Connection Error</h3>
                <p className="text-red-300 text-sm">{error}</p>
                <button
                  onClick={fetchData}
                  className="text-red-400 hover:text-red-300 text-sm underline mt-1"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stats Panel */}
        <StatsPanel stats={stats} isLoading={isLoading} />

        {/* Filter Bar */}
        <FilterBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          osFilter={osFilter}
          setOsFilter={setOsFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          onRefresh={fetchData}
          isLoading={isLoading}
          totalSystems={systems.length}
          filteredCount={filteredSystems.length}
        />

        {/* Systems Grid */}
        {filteredSystems.length === 0 ? (
          <div className="card p-16 text-center">
            <div className="mb-6">
              {systems.length === 0 ? (
                <Monitor className="w-20 h-20 text-slate-600 mx-auto animate-pulse" />
              ) : (
                <div className="relative">
                  <Monitor className="w-20 h-20 text-slate-600 mx-auto" />
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-500/20 border border-amber-500/40 rounded-full flex items-center justify-center">
                    <span className="text-amber-400 text-xs">!</span>
                  </div>
                </div>
              )}
            </div>

            <h3 className="text-2xl font-bold text-slate-300 mb-3">
              {systems.length === 0
                ? "No Systems Connected"
                : "No Results Found"}
            </h3>

            <p className="text-slate-400 mb-6 max-w-md mx-auto leading-relaxed">
              {systems.length === 0
                ? "Start monitoring by running the Electron client on your systems. The client will automatically connect and begin sending health data to this dashboard."
                : `No systems match your current filters. Found ${
                    systems.length
                  } total system${
                    systems.length !== 1 ? "s" : ""
                  } but none match your criteria.`}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {systems.length === 0 ? (
                <>
                  <button
                    onClick={fetchData}
                    className="btn btn-primary"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                        Checking...
                      </>
                    ) : (
                      <>
                        <Monitor className="w-4 h-4 mr-2" />
                        Refresh Data
                      </>
                    )}
                  </button>
                  <div className="text-sm text-slate-500 mt-2">
                    Waiting for clients to connect...
                  </div>
                </>
              ) : (
                <button
                  onClick={() => {
                    setSearchTerm("");
                    setOsFilter("all");
                    setStatusFilter("all");
                  }}
                  className="btn btn-secondary"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Results Summary */}
            <div className="flex items-center justify-between mb-6">
              <div className="text-slate-300">
                <span className="text-lg font-semibold">
                  {filteredSystems.length}
                </span>
                <span className="text-slate-400 ml-1">
                  system{filteredSystems.length !== 1 ? "s" : ""} found
                </span>
                {filteredSystems.length !== systems.length && (
                  <span className="text-slate-500 ml-2">
                    (filtered from {systems.length} total)
                  </span>
                )}
              </div>

              {/* View Options */}
              <div className="flex items-center gap-2">
                <button className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <Monitor className="w-4 h-4" />
                </button>
                <button className="p-2 rounded-lg bg-slate-700/50 text-slate-400 hover:bg-slate-700 transition-colors">
                  <div className="w-4 h-4 grid grid-cols-2 gap-0.5">
                    <div className="bg-current rounded-sm"></div>
                    <div className="bg-current rounded-sm"></div>
                    <div className="bg-current rounded-sm"></div>
                    <div className="bg-current rounded-sm"></div>
                  </div>
                </button>
              </div>
            </div>

            {/* Systems Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 lg:gap-6">
              {filteredSystems.map((system, index) => (
                <div
                  key={system.machineId}
                  className="animate-fade-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <SystemCard system={system} />
                </div>
              ))}
            </div>
          </>
        )}

        {/* Last Update Info */}
        {lastUpdate && (
          <div className="text-center mt-8 text-slate-400 text-sm">
            Last updated: {lastUpdate.toLocaleTimeString()}
            {autoRefresh && (
              <span className="ml-2">
                • Auto-refresh every {refreshInterval}s
              </span>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
