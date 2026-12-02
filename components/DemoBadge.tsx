import React from 'react';
import { Activity } from 'lucide-react';

interface StatusBadgeProps {
  label?: string;
  size?: 'sm' | 'md';
}

export const DemoBadge: React.FC<StatusBadgeProps> = ({ 
  label = 'Live', 
  size = 'sm' 
}) => {
  return (
    <span 
      className={`inline-flex items-center gap-1 font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-200 ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Activity className="w-3 h-3 text-blue-600" />
      <span>{label}</span>
    </span>
  );
};

export const DemoBanner: React.FC = () => {
  // Clean live workspace bar without "demo" warnings
  return null;
};
