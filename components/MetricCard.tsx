import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  icon: LucideIcon;
  iconBgColor?: string;
  iconTextColor?: string;
  subtext?: string;
  badge?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  change,
  trend,
  icon: Icon,
  iconBgColor = 'bg-blue-50',
  iconTextColor = 'text-blue-600',
  subtext,
  badge,
}) => {
  const isPositiveTrend = trend === 'up';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between relative overflow-hidden group">
      {/* Top row: Icon + optional badge */}
      <div className="flex items-start justify-between">
        <div
          className={`flex items-center justify-center w-11 h-11 rounded-xl ${iconBgColor} ${iconTextColor} ring-1 ring-black/5 group-hover:scale-105 transition-transform duration-200`}
        >
          <Icon className="w-5 h-5" />
        </div>
        {badge && (
          <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
            {badge}
          </span>
        )}
      </div>

      {/* Middle row: Value and Title */}
      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1 tracking-tight">
          {value}
        </p>
      </div>

      {/* Bottom row: Trend indicator and subtext */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1 font-medium">
          {trend !== 'neutral' && (
            <span
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-semibold text-[11px] ${
                isPositiveTrend
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {isPositiveTrend ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {change}
            </span>
          )}
          {trend === 'neutral' && (
            <span className="text-slate-500">{change}</span>
          )}
        </div>
        {subtext && (
          <span className="text-slate-600 truncate max-w-[130px]" title={subtext}>
            {subtext}
          </span>
        )}
      </div>
    </div>
  );
};
