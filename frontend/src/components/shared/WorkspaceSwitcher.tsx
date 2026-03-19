'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Grid, Building2, ShieldAlert, Cpu, ChevronRight } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';

export const WorkspaceSwitcher: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { user } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (user?.role !== 'SUPER_ADMIN') return null;

  const workspaces = [
    {
      name: 'SysAdmin Portal',
      description: 'Infrastructure & IoT control',
      href: '/sysadmin/dashboard',
      icon: <Cpu size={20} />,
      activeColor: 'text-[#4680FF]',
      activeBg: 'bg-[#F0F4FF]',
      isActive: pathname.startsWith('/sysadmin'),
    },
    {
      name: 'HR Portal',
      description: 'Human resources & personnel',
      href: '/hr/users',
      icon: <Building2 size={20} />,
      activeColor: 'text-emerald-500',
      activeBg: 'bg-emerald-50',
      isActive: pathname.startsWith('/hr'),
    },
    {
      name: 'Security Ops',
      description: 'Real-time monitoring & alerts',
      href: '/security/live-monitor',
      icon: <ShieldAlert size={20} />,
      activeColor: 'text-red-500',
      activeBg: 'bg-red-50',
      isActive: pathname.startsWith('/security'),
    },
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-3 rounded-none transition-all duration-300 relative group ${
          isOpen ? 'bg-[#262626] text-white' : 'text-[#8C8C8C] hover:text-[#4680FF] hover:bg-[#E9F0FF]'
        }`}
      >
        <Grid size={20} className={isOpen ? 'rotate-90 transition-transform' : ''} />
        {!isOpen && (
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#4680FF] rounded-none animate-pulse border-2 border-white" />
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full mt-4 right-0 w-[320px] bg-white rounded-none shadow-2xl shadow-[#262626]/10 border border-[#F0F0F0] overflow-hidden animate-in slide-in-from-top-4 duration-300 z-50">
          <div className="p-6 bg-[#F8F9FA]/50 border-b border-[#F0F0F0]">
            <h3 className="text-[10px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.2em]">SAMS Workspace Switcher</h3>
            <p className="text-xs font-bold text-[#262626] mt-1">Multi-Portal Management</p>
          </div>

          <div className="p-3 space-y-2">
            {workspaces.map((workspace) => (
              <Link
                key={workspace.name}
                href={workspace.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center p-4 rounded-none transition-all group ${
                  workspace.isActive 
                    ? `${workspace.activeBg} pointer-events-none ring-1 ring-inset ring-current/10` 
                    : 'hover:bg-[#F8F9FA]'
                }`}
              >
                <div className={`w-12 h-12 rounded-none flex items-center justify-center transition-all ${
                  workspace.isActive ? `${workspace.activeColor} bg-white shadow-sm` : 'bg-[#E9F0FF]/30 text-[#8C8C8C] group-hover:bg-[#4680FF] group-hover:text-white'
                }`}>
                  {workspace.icon}
                </div>
                
                <div className="ml-4 flex-1">
                  <p className={`text-xs font-bold font-sans uppercase tracking-tight ${workspace.isActive ? workspace.activeColor : 'text-[#262626]'}`}>
                    {workspace.name}
                  </p>
                  <p className="text-[10px] font-bold text-[#8C8C8C] tracking-tight mt-0.5 whitespace-nowrap">
                    {workspace.description}
                  </p>
                </div>

                {workspace.isActive ? (
                  <div className={`text-[8px] font-bold font-sans uppercase px-2 py-1 rounded-none opacity-50 ${workspace.activeColor} ${workspace.activeBg} border border-current/20`}>
                    Active
                  </div>
                ) : (
                  <ChevronRight size={14} className="text-[#BFBFBF] group-hover:text-[#4680FF] group-hover:translate-x-1 transition-all" />
                )}
              </Link>
            ))}
          </div>

          <div className="p-4 bg-[#F8F9FA] border-t border-[#F0F0F0] text-center">
             <button className="text-[9px] font-bold font-sans text-[#8C8C8C] uppercase tracking-[0.25em] hover:text-[#4680FF] transition-all">
                Unified Control Plane v2.0
             </button>
          </div>
        </div>
      )}
    </div>
  );
};
