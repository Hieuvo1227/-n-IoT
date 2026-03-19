'use client';

import React from 'react';
import { Activity, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';

interface PageHeaderProps {
  title: string;
  description?: string;
  portalName?: string;
  children?: React.ReactNode; // For action buttons
}

/**
 * Standardized Page Header for SAMS Admin Portals
 * Provides a consistent "Command Center" aesthetic with portal identification.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({ 
  title, 
  description, 
  portalName, 
  children 
}) => {
  const { user } = useAuth();

  // Determine portal color/text if not provided
  const displayPortal = portalName || (user?.role === 'SUPER_ADMIN' ? 'SYSADMIN' : user?.role || 'SAMS');

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-2 mb-10 group/header">
      <div className="space-y-4">
        <div className="flex flex-col space-y-2">
          {/* Portal Identification Label */}
          <div className="inline-flex items-center space-x-2">
            <ShieldCheck size={14} className="text-[#4680FF]" />
            <span className="text-[11px] font-bold text-[#4680FF] uppercase tracking-widest font-sans">
              Active Portal: {displayPortal} SERVICE
            </span>
          </div>

          {/* Main Title with Blue Accent */}
          <div className="flex items-center space-x-3">
            <div className="h-8 w-1.5 bg-[#4680FF] shadow-[0_0_12px_rgba(70,128,255,0.4)] transition-all group-hover/header:h-10" />
            <h1 className="text-3xl font-bold text-[#262626] tracking-tight uppercase leading-none font-sans">
              {title}
            </h1>
          </div>
        </div>

        {/* Description and Operational Metadata */}
        <div className="space-y-2">
          {description && (
            <p className="text-[#8C8C8C] font-bold text-sm tracking-tight max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
          <div className="flex items-center space-x-3">
            <Activity size={12} className="text-[#4680FF] animate-pulse" />
            <p className="text-[#BFBFBF] font-bold font-sans text-[9px] uppercase tracking-[0.2em]">
              Status: <span className="text-emerald-500">Secured</span> | Node: <span className="text-[#262626]">VN-SAMS-01</span> | Sync: <span className="text-[#262626]">Real-time</span>
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons Slot */}
      <div className="flex items-center gap-3">
        {children}
      </div>
    </div>
  );
};
