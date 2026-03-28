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

  // Map roles to Vietnamese titles for the portal badge
  const roleMap: Record<string, string> = {
    'SYSADMIN': 'QUẢN TRỊ ADMIN',
    'HR': 'NHÂN SỰ & CÔNG TÁC',
    'SECURITY': 'AN NINH TÒA NHÀ',
    'USER': 'CỔNG NGƯỜI DÙNG'
  };

  const priorityRoles = ['SUPER_ADMIN', 'HR', 'SECURITY', 'USER'];
  const primaryRole = user?.roles ? priorityRoles.find(r => user.roles.includes(r)) || user.roles[0] : null;
  const displayPortal = portalName || (primaryRole ? roleMap[primaryRole] || primaryRole : 'HỆ THỐNG SAMS');

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-2 mb-10 group/header">
      <div className="space-y-4">
        <div className="flex flex-col space-y-2">
          {/* Main Title with Blue Accent */}
          <div className="flex items-center space-x-3">
            <div className="h-8 w-1.5 bg-[#4680FF]" />
            <h1 className="text-3xl font-bold text-[#262626] tracking-tight uppercase leading-none font-display">
              {title}
            </h1>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          {description && (
            <p className="text-[#8C8C8C] font-bold text-sm tracking-tight max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Action Buttons Slot */}
      <div className="flex items-center gap-3">
        {children}
      </div>
    </div>
  );
};
