import React from 'react';
import { Monitor, AlertTriangle, CheckCircle, XCircle, Activity } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const StatsPanel = ({ stats, isLoading }) => {
  const statsData = [
    {
      title: 'Total Systems',
      value: stats?.totalSystems || 0,
      icon: Monitor,
      color: 'blue',
      description: 'Monitored systems'
    },
    {
      title: 'Healthy',
      value: stats?.healthySystems || 0,
      icon: CheckCircle,
      color: 'green',
      description: 'No issues detected'
    },
    {
      title: 'Warning',
      value: stats?.warningSystems || 0,
      icon: AlertTriangle,
      color: 'yellow',
      description: 'Minor issues found'
    },
    {
      title: 'Critical',
      value: stats?.criticalSystems || 0,
      icon: XCircle,
      color: 'red',
      description: 'Require attention'
    }
  ];

  const getColorClasses = (color) => {
    const colors = {
      blue: {
        bg: 'bg-blue-500/20',
        text: 'text-blue-400',
        border: 'border-blue-500/30',
        glow: 'shadow-glow-blue'
      },
      green: {
        bg: 'bg-emerald-500/20',
        text: 'text-emerald-400',
        border: 'border-emerald-500/30',
        glow: 'shadow-glow'
      },
      yellow: {
        bg: 'bg-amber-500/20',
        text: 'text-amber-400',
        border: 'border-amber-500/30',
        glow: 'shadow-glow-yellow'
      },
      red: {
        bg: 'bg-red-500/20',
        text: 'text-red-400',
        border: 'border-red-500/30',
        glow: 'shadow-glow-red'
      }
    };
    return colors[color];
  };

  const getLastUpdateText = () => {
    if (!stats?.latestCheckin) return 'No recent updates';
    try {
      return formatDistanceToNow(new Date(stats.latestCheckin), { addSuffix: true });
    } catch {
      return 'Unknown';
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="card p-6">
            <div className="animate-pulse">
              <div className="flex items-center justify-between mb-4">
                <div className="w-8 h-8 bg-slate-700 rounded-lg"></div>
                <div className="w-12 h-6 bg-slate-700 rounded"></div>
              </div>
              <div className="w-24 h-4 bg-slate-700 rounded mb-2"></div>
              <div className="w-32 h-3 bg-slate-700 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mb-8">
      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {statsData.map((stat, index) => {
          const colors = getColorClasses(stat.color);
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className={`card card-hover p-6 border ${colors.border} ${colors.glow} animate-fade-in`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl ${colors.bg} border ${colors.border}`}>
                  <Icon className={`w-6 h-6 ${colors.text}`} />
                </div>
                <div className="text-right">
                  <div className={`text-2xl font-bold ${colors.text}`}>
                    {stat.value}
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-slate-200 font-medium mb-1">{stat.title}</h3>
                <p className="text-slate-400 text-sm">{stat.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Additional Info Panel */}
      <div className="glass rounded-xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-500/30">
              <Activity className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-slate-200 font-medium">System Status</h3>
              <p className="text-slate-400 text-sm">Last update: {getLastUpdateText()}</p>
            </div>
          </div>

          {/* Health Percentage */}
          <div className="text-right">
            {stats?.totalSystems > 0 ? (
              <>
                <div className="text-lg font-semibold text-slate-200">
                  {Math.round(((stats.healthySystems || 0) / stats.totalSystems) * 100)}% Healthy
                </div>
                <div className="w-32 bg-slate-700 rounded-full h-2 mt-1">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-2 rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.round(((stats.healthySystems || 0) / stats.totalSystems) * 100)}%`
                    }}
                  ></div>
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {stats.healthySystems}/{stats.totalSystems} systems
                </div>
              </>
            ) : (
              <>
                <div className="text-lg font-semibold text-slate-400">
                  No Data
                </div>
                <div className="w-32 bg-slate-700 rounded-full h-2 mt-1">
                  <div className="bg-slate-600 h-2 rounded-full w-full"></div>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  No systems monitored
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;