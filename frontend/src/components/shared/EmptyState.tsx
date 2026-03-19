'use client';

import React from 'react';
import { LucideIcon, Search } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ 
  title, 
  description, 
  icon: Icon = Search, 
  action,
  className = ''
}) => {
  return (
    <div className={`py-20 bg-white border border-[#F0F0F0] rounded-none flex flex-col items-center justify-center text-center px-6 animate-in fade-in zoom-in-95 duration-500 ${className}`}>
      <div className="w-20 h-20 bg-[#F8F9FA] rounded-none flex items-center justify-center text-[#BFBFBF] mb-6 shadow-inner">
        <Icon size={36} strokeWidth={1.5} />
      </div>
      <h3 className="text-sm font-bold text-[#262626] uppercase tracking-[0.2em] italic mb-2">
        {title}
      </h3>
      {description && (
        <p className="text-xs font-semibold text-[#8C8C8C] max-w-xs leading-relaxed mb-8">
          {description}
        </p>
      )}
      {action && (
        <div className="animate-in slide-in-from-bottom-2 duration-700">
          {action}
        </div>
      )}
    </div>
  );
};
