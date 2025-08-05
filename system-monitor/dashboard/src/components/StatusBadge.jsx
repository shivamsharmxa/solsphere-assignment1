import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Clock, HelpCircle } from 'lucide-react';

const StatusBadge = ({ status, children, size = 'sm', showIcon = true }) => {
  const getStatusConfig = (status) => {
    switch (status) {
      case 'healthy':
      case 'success':
      case true:
        return {
          icon: CheckCircle,
          classes: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
          iconColor: 'text-emerald-400',
          text: children || 'Healthy'
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          classes: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
          iconColor: 'text-amber-400',
          text: children || 'Warning'
        };
      case 'critical':
      case 'error':
      case false:
        return {
          icon: XCircle,
          classes: 'bg-red-500/20 text-red-400 border-red-500/30',
          iconColor: 'text-red-400',
          text: children || 'Critical'
        };
      case 'checking':
      case 'loading':
        return {
          icon: Clock,
          classes: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
          iconColor: 'text-blue-400',
          text: children || 'Checking...'
        };
      case 'unknown':
      default:
        return {
          icon: HelpCircle,
          classes: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
          iconColor: 'text-slate-400',
          text: children || 'Unknown'
        };
    }
  };

  const sizeClasses = {
    xs: 'px-2 py-1 text-xs',
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base'
  };

  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <span className={`
      inline-flex items-center gap-1.5 rounded-full border font-medium
      ${config.classes}
      ${sizeClasses[size]}
      transition-all duration-200
    `}>
      {showIcon && (
        <Icon className={`${iconSizes[size]} ${config.iconColor}`} />
      )}
      <span>{config.text}</span>
    </span>
  );
};

export default StatusBadge;