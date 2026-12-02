import React from 'react';
import { Activity } from '@/lib/demo-data';
import {
  Sparkles,
  Bug,
  RotateCcw,
  Network,
  FileSearch,
} from 'lucide-react';

interface ActivitiesListProps {
  activities: Activity[];
}

export const ActivitiesList: React.FC<ActivitiesListProps> = ({ activities }) => {
  const getIcon = (type: Activity['type']) => {
    switch (type) {
      case 'test-case':
        return <Sparkles className="w-3.5 h-3.5 text-blue-600" />;
      case 'bug':
        return <Bug className="w-3.5 h-3.5 text-rose-600" />;
      case 'regression':
        return <RotateCcw className="w-3.5 h-3.5 text-amber-600" />;
      case 'api':
        return <Network className="w-3.5 h-3.5 text-emerald-600" />;
      case 'requirement':
        return <FileSearch className="w-3.5 h-3.5 text-indigo-600" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-slate-600" />;
    }
  };

  const getIconBg = (type: Activity['type']) => {
    switch (type) {
      case 'test-case':
        return 'bg-blue-50 border-blue-100';
      case 'bug':
        return 'bg-rose-50 border-rose-100';
      case 'regression':
        return 'bg-amber-50 border-amber-100';
      case 'api':
        return 'bg-emerald-50 border-emerald-100';
      case 'requirement':
        return 'bg-indigo-50 border-indigo-100';
      default:
        return 'bg-slate-100 border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Recent QA Activities
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live audit stream of test creations, runs, and logged defects
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Feed
          </span>
        </div>

        {/* Activity items */}
        <div className="mt-4 space-y-4">
          {activities.map((act) => (
            <div key={act.id} className="flex items-start gap-3 text-xs group">
              {/* Avatar Pill */}
              <div
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${getIconBg(
                  act.type
                )}`}
              >
                {getIcon(act.type)}
              </div>

              {/* Text content */}
              <div className="flex-1 min-w-0">
                <p className="text-slate-800 leading-snug">
                  <span className="font-semibold text-slate-900">{act.user}</span>{' '}
                  <span className="text-slate-600">{act.action}</span>{' '}
                  <span className="font-medium text-blue-600 hover:underline cursor-pointer">
                    {act.target}
                  </span>
                </p>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  {act.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 text-center">
        <button
          type="button"
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1"
        >
          View Full Audit Trail &rarr;
        </button>
      </div>
    </div>
  );
};
