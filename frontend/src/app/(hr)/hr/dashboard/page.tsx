'use client';

import React, { useEffect, useState } from 'react';
import { Users, Shield, FileText, ChevronRight, Filter, Calendar, Settings, BadgeCheck } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';

export default function HRDashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeRules: 0,
    pendingReports: 12,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [users, rules] = await Promise.all([
          apiClient.get('/users'),
          apiClient.get('/access-rules'),
        ]);
        setStats({
          totalUsers: users.data.length,
          activeRules: rules.data.length,
          pendingReports: 8,
        });
      } catch (error) {
        console.error('Portal error', error);
      }
    };
    fetchStats();
  }, []);

  const summaryStats = [
    { label: 'Total Personnel', value: stats.totalUsers, trend: '+4 new', icon: <Users size={18} /> },
    { label: 'Active Policies', value: stats.activeRules, trend: 'Updated', icon: <Shield size={18} /> },
    { label: 'Pending Audits', value: stats.pendingReports, trend: 'High Priority', icon: <FileText size={18} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('dashboard' as any) || "Human Resource Management"}
        description="Centralized command for directory management, access credentials, and corporate policy distribution."
        portalName="HR PORTAL"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {summaryStats.map((stat, idx) => (
          <Card key={idx} className="hover:border-[#4680FF]/30 transition-all group">
             <div className="space-y-5">
                <div className="flex items-center justify-between">
                   <div className="w-10 h-10 bg-[#F0F4FF] text-[#4680FF] rounded-xl flex items-center justify-center transition-transform group-hover:scale-110">
                      {stat.icon}
                   </div>
                   <button className="p-2 text-[#BFBFBF] hover:text-[#4680FF] transition-colors">
                      <Filter size={14} />
                   </button>
                </div>
                <div>
                   <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">{stat.label}</p>
                   <p className="text-3xl font-bold font-sans text-[#262626] tracking-tight mt-1">{stat.value}</p>
                </div>
                <div className="pt-4 border-t border-[#F8F9FA] flex items-center justify-between">
                   <span className={`text-[9px] font-bold font-sans uppercase tracking-widest px-2 py-0.5 rounded-none ${idx === 2 ? 'bg-amber-50 text-amber-500' : 'bg-[#F0F4FF] text-[#4680FF]'}`}>
                      {stat.trend}
                   </span>
                   <span className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-tight italic">Validated Stats</span>
                </div>
             </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Management Cards */}
        <div className="space-y-6">
           <div className="flex items-center space-x-2 px-1">
              <BadgeCheck size={16} className="text-[#4680FF]" />
              <h3 className="text-[11px] font-bold font-sans text-[#262626] uppercase tracking-[0.2em] italic">Priority Management</h3>
           </div>
           
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Card className="hover:border-[#4680FF]/20 cursor-pointer group bg-white">
                 <div className="space-y-4 text-center">
                    <div className="w-12 h-12 bg-[#F0F4FF] text-[#4680FF] rounded-none mx-auto flex items-center justify-center group-hover:bg-[#4680FF] group-hover:text-white transition-all">
                       <Calendar size={20} />
                    </div>
                    <div>
                       <h4 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-tight">Export Payroll</h4>
                       <p className="text-[10px] font-bold text-[#BFBFBF] mt-1 uppercase tracking-tight">Generate Attendance LOGS</p>
                    </div>
                 </div>
              </Card>

              <Card className="hover:border-[#4680FF]/20 cursor-pointer group bg-white">
                 <div className="space-y-4 text-center">
                    <div className="w-12 h-12 bg-[#F0F4FF] text-[#4680FF] rounded-none mx-auto flex items-center justify-center group-hover:bg-[#4680FF] group-hover:text-white transition-all">
                       <Settings size={20} />
                    </div>
                    <div>
                       <h4 className="text-xs font-bold font-sans text-[#262626] uppercase tracking-tight">Policy Review</h4>
                       <p className="text-[10px] font-bold text-[#BFBFBF] mt-1 uppercase tracking-tight">Audit Security Compliance</p>
                    </div>
                 </div>
              </Card>
           </div>
        </div>

        {/* Recent Personnel Activity */}
        <Card title="Personnel Logs" description="Recent employee activity and onboarding status">
           <div className="space-y-1">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-none hover:bg-[#F8F9FA] transition-all group cursor-pointer">
                   <div className="flex items-center space-x-4">
                      <div className="h-10 w-10 rounded-none bg-[#F0F4FF] border border-[#F0F0F0] overflow-hidden">
                         <img src={`https://i.pravatar.cc/150?u=hr${i}`} className="w-full h-full object-cover" alt="User" />
                      </div>
                      <div>
                         <p className="text-sm font-bold text-[#262626]">Employee {i === 1 ? 'Onboarded' : 'Badge Update'}</p>
                         <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">PERSON-{100 + i} • {i}h ago</p>
                      </div>
                   </div>
                   <ChevronRight size={14} className="text-[#BFBFBF] group-hover:text-[#4680FF] group-hover:translate-x-1 transition-all" />
                </div>
              ))}
           </div>
           <div className="mt-4 pt-4 border-t border-[#F8F9FA] text-center">
              <button className="text-[9px] font-bold font-sans text-[#4680FF] uppercase tracking-[0.3em] hover:underline">Download Global HR Archive</button>
           </div>
        </Card>
      </div>
    </div>
  );
}
