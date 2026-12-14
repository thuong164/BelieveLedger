import React from 'react';
import { ShieldCheck, FileCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import type { TrustTierLevel } from '../../types';
import { TRUST_TIER_LABELS } from '../../constants/labels';

export interface TrustBadgeProps {
  tier: TrustTierLevel;
  score?: number;
  showScore?: boolean;
  severity?: 'auto' | 'high' | 'medium' | 'low' | 'neutral';
  metricKey?: string;
  metricName?: string;
  sources?: string[];
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  showIcon?: boolean;
  showActionHint?: boolean;
  actionLabel?: string;
  interactive?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
}

export default function TrustBadge({
  tier,
  score,
  showScore = true,
  severity = 'auto',
  metricKey,
  metricName,
  sources: _sources,
  size = 'sm',
  showLabel = true,
  showIcon = true,
  showActionHint = false,
  actionLabel,
  interactive = true,
  onClick,
  className = '',
}: TrustBadgeProps) {
  const meta = TRUST_TIER_LABELS[tier] || TRUST_TIER_LABELS['3'];

  // Resolve semantic severity tone:
  // If severity is explicitly passed ('high', 'medium', 'low', 'neutral'), use it.
  // If severity is 'auto' (or omitted):
  //   - If score is provided: <60 => 'low' (Rose), 60..74.9 => 'medium' (Amber), >=75 => 'high' (Emerald)
  //   - If score is not provided: fallback to tier's default styling
  const resolvedSeverity: 'high' | 'medium' | 'low' | 'neutral' | 'tier_default' =
    severity && severity !== 'auto'
      ? severity
      : score !== undefined
      ? score < 60
        ? 'low'
        : score < 75
        ? 'medium'
        : 'high'
      : 'tier_default';

  const getSeverityClasses = () => {
    switch (resolvedSeverity) {
      case 'low':
        return {
          container: 'bg-rose-50 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700 ring-1 ring-rose-400/30',
          iconColor: 'text-rose-600 dark:text-rose-400',
          ringFocus: 'focus:ring-rose-500',
        };
      case 'medium':
        return {
          container: 'bg-amber-50 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 ring-1 ring-amber-400/30',
          iconColor: 'text-amber-700 dark:text-amber-400',
          ringFocus: 'focus:ring-amber-500',
        };
      case 'high':
        return {
          container: 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700 ring-1 ring-emerald-400/30',
          iconColor: 'text-emerald-700 dark:text-emerald-400',
          ringFocus: 'focus:ring-emerald-500',
        };
      case 'neutral':
        return {
          container: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700',
          iconColor: 'text-slate-500 dark:text-slate-400',
          ringFocus: 'focus:ring-slate-500',
        };
      case 'tier_default':
      default:
        return {
          container: meta.colorClass,
          iconColor:
            tier === '1A'
              ? 'text-amber-700 dark:text-amber-400'
              : tier === '1B'
              ? 'text-emerald-700 dark:text-emerald-400'
              : tier === '2'
              ? 'text-blue-700 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400',
          ringFocus: 'focus:ring-emerald-500',
        };
    }
  };

  const severityClasses = getSeverityClasses();

  const getIcon = () => {
    const iconSize = size === 'xs' ? 12 : size === 'md' ? 16 : 14;
    if (resolvedSeverity === 'low') {
      return <AlertCircle size={iconSize} className={`${severityClasses.iconColor} shrink-0`} />;
    }
    switch (tier) {
      case '1A':
        return <ShieldCheck size={iconSize} className={`${severityClasses.iconColor} shrink-0`} />;
      case '1B':
        return <FileCheck size={iconSize} className={`${severityClasses.iconColor} shrink-0`} />;
      case '2':
        return <CheckCircle2 size={iconSize} className={`${severityClasses.iconColor} shrink-0`} />;
      case '3':
      default:
        return <AlertCircle size={iconSize} className={`${severityClasses.iconColor} shrink-0`} />;
    }
  };

  const sizeClasses = {
    xs: 'text-[0.625rem] px-2 py-0.5 gap-1 rounded-md',
    sm: 'text-xs px-2.5 py-1 gap-1.5 rounded-lg',
    md: 'text-xs sm:text-sm px-3 py-1.5 gap-2 rounded-xl',
  }[size];

  const handleClick = (e: React.MouseEvent) => {
    if (interactive && onClick) {
      e.stopPropagation();
      onClick(e);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (interactive && onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.stopPropagation();
      onClick(e as unknown as React.MouseEvent);
    }
  };

  const displayScore = score ?? meta.confidenceScore;
  const tooltipText = `${metricName ? metricName + ': ' : ''}${meta.name} (${displayScore}/100)${interactive && onClick ? ' • Nhấp để xem con dấu niêm phong dữ liệu' : ''}`;

  return (
    <div
      role={interactive && onClick ? 'button' : undefined}
      tabIndex={interactive && onClick ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      title={tooltipText}
      aria-label={tooltipText}
      className={`inline-flex items-center font-semibold transition-[transform,colors] duration-150 select-none whitespace-nowrap shrink-0 border ${severityClasses.container} ${sizeClasses} ${
        interactive && onClick
          ? `cursor-pointer hover:shadow-xs hover:scale-[1.02] active:scale-[0.98] ring-offset-1 focus:outline-none focus:ring-2 ${severityClasses.ringFocus}`
          : ''
      } ${className}`}
      data-metric-key={metricKey}
    >
      {showIcon && getIcon()}
      {showLabel && (
        <span className="tracking-tight font-medium whitespace-nowrap">
          {meta.badgeName}
        </span>
      )}
      {showScore && score !== undefined && (
        <span className="font-mono font-bold text-[0.6875rem] opacity-90 pl-0.5">
          {score.toFixed(score % 1 === 0 ? 0 : 1)}
        </span>
      )}
      {interactive && onClick && (
        actionLabel ? (
          <span className="text-[0.625rem] font-bold underline decoration-dotted ml-1 opacity-90">
            {actionLabel}
          </span>
        ) : showActionHint ? (
          <span className="text-[0.625rem] font-bold ml-1 opacity-80 hover:opacity-100">
            Xem &rarr;
          </span>
        ) : (
          <span className="text-[0.625rem] font-bold ml-1 opacity-80 hover:opacity-100 inline-flex items-center gap-0.5">
            Xem con dấu &rarr;
          </span>
        )
      )}
    </div>
  );
}
