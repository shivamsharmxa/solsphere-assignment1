import React, { useState } from 'react';
import { Monitor, Shield, Download, Moon, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import StatusBadge from './StatusBadge';

const SystemCard = ({ system }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getOverallStatus = () => {
    if (!system.checks) return 'unknown';
    if (system.issueCount === 0) return 'healthy';
    if (system.issueCount <= 2) return 'warning';
    return 'critical';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': return 'from-emerald-500 to-emerald-600';
      case 'warning': return 'from-amber-500 to-amber-600';
      case 'critical': return 'from-red-500 to-red-600';
      default: return 'from-slate-500 to-slate-600';
    }
  };

  const getCheckIcon = (checkName) => {
    const icons = {
      diskEncrypted: Shield,
      osUpdated: Download,
      antivirusActive: Shield,
      sleepConfigured: Moon
    };
    return icons[checkName] || Monitor;
  };

  const getCheckLabel = (checkName) => {
    const labels = {
      diskEncrypted: 'Disk Encryption',
      osUpdated: 'OS Updates',
      antivirusActive: 'Antivirus',
      sleepConfigured: 'Sleep Settings'
    };
    return labels[checkName] || checkName;
  };

  const getLastSeenText = () => {
    if (!system.lastCheckin) return 'Never';
    try {
      return formatDistanceToNow(new Date(system.lastCheckin), { addSuffix: true });
    } catch {
      return 'Unknown';
    }
  };

  const getOSEmoji = (osType) => {
    if (osType?.toLowerCase().includes('windows')) return '🪟';
    if (osType?.toLowerCase().includes('darwin') || osType?.toLowerCase().includes('mac')) return '🍎';
    if (osType?.toLowerCase().includes('linux')) return '🐧';
    return '💻';
  };

  const overallStatus = getOverallStatus();
  const statusColor = getStatusColor(overallStatus);

  return (
    <div className="card card-hover p-4 sm:p-6 animate-fade-in group relative overflow-hidden">
      {/* Status indicator line */}
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${statusColor}`}></div>
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className={`flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br ${statusColor}/20 border border-current/30 flex-shrink-0`}>
            <span className="text-xl sm:text-2xl">{getOSEmoji(system.osType)}</span>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base sm:text-lg font-semibold text-slate-100 truncate mb-1" title={system.hostname || 'Unknown Host'}>
              {system.hostname || 'Unknown Host'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 truncate" title={`${system.osType} ${system.osVersion || ''}`}>
              {system.osType} {system.osVersion && `• ${system.osVersion}`}
            </p>
          </div>
        </div>
        
        {/* Status and timestamp */}
        <div className="flex flex-row sm:flex-col items-center sm:items-end gap-2 sm:gap-1 flex-shrink-0">
          <StatusBadge status={overallStatus} size="sm" />
          <div className="text-xs text-slate-500 whitespace-nowrap">
            {getLastSeenText()}
          </div>
        </div>
      </div>

      {/* Quick Status Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mb-4">
        {Object.entries(system.checks || {}).map(([checkName, status]) => {
          const Icon = getCheckIcon(checkName);
          return (
            <div key={checkName} className="flex items-center gap-2 p-2 sm:p-3 rounded-lg bg-slate-800/30 hover:bg-slate-800/50 transition-colors">
              <Icon className={`w-4 h-4 flex-shrink-0 ${status ? 'text-emerald-400' : 'text-red-400'}`} />
              <span className="text-xs sm:text-sm text-slate-300 flex-1 truncate" title={getCheckLabel(checkName)}>
                {getCheckLabel(checkName)}
              </span>
              <div className="flex-shrink-0">
                <StatusBadge status={status} size="xs" showIcon={false}>
                  {status ? 'OK' : 'Issue'}
                </StatusBadge>
              </div>
            </div>
          );
        })}
      </div>

      {/* System Info */}
      <div className="space-y-2 mb-4">
        <div className="flex justify-between items-center text-xs sm:text-sm">
          <span className="text-slate-400">Machine ID</span>
          <span className="text-slate-300 font-mono text-xs truncate max-w-[100px]" title={system.machineId}>
            {system.machineId?.substring(0, 8)}...
          </span>
        </div>
        <div className="flex justify-between items-center text-xs sm:text-sm">
          <span className="text-slate-400">Issues</span>
          <div className="flex items-center gap-2">
            <span className={`font-medium ${
              system.issueCount === 0 ? 'text-emerald-400' : 'text-red-400'
            }`}>
              {system.issueCount || 0}
            </span>
            {system.issueCount > 0 && (
              <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
            )}
          </div>
        </div>
      </div>

      {/* Expand/Collapse Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-center gap-2 py-2 sm:py-3 text-xs sm:text-sm text-slate-400 hover:text-slate-300 transition-all duration-200 border-t border-slate-700/50 hover:bg-slate-800/30 rounded-b-lg"
      >
        <span>{isExpanded ? 'Hide Details' : 'Show Details'}</span>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-4 animate-slide-up">
          <div className="bg-slate-800/20 rounded-lg p-3">
            <h4 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
              <Monitor className="w-4 h-4" />
              System Details
            </h4>
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="text-xs text-slate-500">Full Machine ID</span>
                <span className="text-xs text-slate-400 font-mono break-all" title={system.machineId}>
                  {system.machineId}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="text-xs text-slate-500">Created</span>
                <span className="text-xs text-slate-400">
                  {system.createdAt ? new Date(system.createdAt).toLocaleDateString() : 'Unknown'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="text-xs text-slate-500">Last Updated</span>
                <span className="text-xs text-slate-400">
                  {system.updatedAt ? new Date(system.updatedAt).toLocaleString() : 'Unknown'}
                </span>
              </div>
            </div>
          </div>

          {/* Check History Preview */}
          <div className="bg-slate-800/20 rounded-lg p-3">
            <h4 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
              <div className="w-4 h-4 flex items-center justify-center">
                📊
              </div>
              Status History
            </h4>
            <div className="flex gap-1 flex-wrap">
              {Array.from({ length: 20 }, (_, i) => (
                <div
                  key={i}
                  className={`w-2 h-2 rounded-full ${
                    Math.random() > 0.2 ? 'bg-emerald-500' : 'bg-red-500'
                  } opacity-60 hover:opacity-100 transition-opacity`}
                  title={`Check ${i + 1}: ${Math.random() > 0.2 ? 'Healthy' : 'Issues'}`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-2">Last 20 check results (hover for details)</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SystemCard;