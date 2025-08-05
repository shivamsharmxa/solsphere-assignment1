import React from 'react';
import { Search, Filter, RefreshCw, Download } from 'lucide-react';

const FilterBar = ({ 
  searchTerm, 
  setSearchTerm, 
  osFilter, 
  setOsFilter, 
  statusFilter, 
  setStatusFilter,
  onRefresh,
  isLoading,
  totalSystems,
  filteredCount
}) => {
  const osTypes = ['All', 'Windows', 'Darwin', 'Linux'];
  const statusTypes = [
    { value: 'all', label: 'All Systems' },
    { value: 'healthy', label: 'Healthy' },
    { value: 'issues', label: 'With Issues' },
    { value: 'critical', label: 'Critical' }
  ];

  return (
    <div className="glass rounded-xl p-4 mb-6">
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search systems..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10 pr-4 w-full sm:w-64"
            />
          </div>

          {/* OS Filter */}
          <div className="relative">
            <select
              value={osFilter}
              onChange={(e) => setOsFilter(e.target.value)}
              className="select appearance-none pr-8"
            >
              {osTypes.map(os => (
                <option key={os} value={os.toLowerCase()}>
                  {os} OS
                </option>
              ))}
            </select>
            <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="select appearance-none pr-8"
            >
              {statusTypes.map(status => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
            <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Actions and Stats */}
        <div className="flex items-center gap-3">
          {/* Results Count */}
          <div className="text-sm">
            {filteredCount !== totalSystems ? (
              <div className="flex items-center gap-2">
                <span className="text-slate-200 font-semibold text-base">{filteredCount}</span>
                <span className="text-slate-400">of</span>
                <span className="text-slate-300 font-medium">{totalSystems}</span>
                <span className="text-slate-500">systems</span>
                <div className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse"></div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-emerald-400 font-semibold text-base">{totalSystems}</span>
                <span className="text-slate-400">systems total</span>
                {totalSystems > 0 && (
                  <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
                )}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Refresh Button */}
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="btn btn-secondary"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Export Button (placeholder) */}
            <button
              className="btn btn-secondary"
              title="Export data"
              onClick={() => {
                // Placeholder for export functionality
                console.log('Export data functionality would go here');
              }}
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Filters Indicator */}
      {(searchTerm || osFilter !== 'all' || statusFilter !== 'all') && (
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-700/50">
          <span className="text-xs text-slate-400">Active filters:</span>
          <div className="flex gap-2">
            {searchTerm && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-md text-xs">
                Search: "{searchTerm}"
                <button
                  onClick={() => setSearchTerm('')}
                  className="hover:text-emerald-300"
                >
                  ×
                </button>
              </span>
            )}
            {osFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-500/20 text-blue-400 rounded-md text-xs">
                OS: {osFilter}
                <button
                  onClick={() => setOsFilter('all')}
                  className="hover:text-blue-300"
                >
                  ×
                </button>
              </span>
            )}
            {statusFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-500/20 text-amber-400 rounded-md text-xs">
                Status: {statusTypes.find(s => s.value === statusFilter)?.label}
                <button
                  onClick={() => setStatusFilter('all')}
                  className="hover:text-amber-300"
                >
                  ×
                </button>
              </span>
            )}
          </div>
          <button
            onClick={() => {
              setSearchTerm('');
              setOsFilter('all');
              setStatusFilter('all');
            }}
            className="text-xs text-slate-400 hover:text-slate-300 ml-2"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
};

export default FilterBar;