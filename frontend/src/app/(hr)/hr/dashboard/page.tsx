'use client';

import React, { useEffect, useState } from 'react';
import { Users, Shield, FileText, Filter, Calendar, Settings, BadgeCheck, Download } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import apiClient from '@/lib/api-client';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';

const COLORS = ['#4680FF', '#1AC597', '#FADB14', '#FF4D4F', '#722ED1'];

export default function HRDashboardPage() {
  const { t } = useTranslation();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/stats/overview');
      setData(res.data);
    } catch (error) {
      console.error('Failed to fetch HR stats', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleExportCsv = async () => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30); // 30 days range

    const startStr = start.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];

    window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/stats/export-logs?startDate=${startStr}&endDate=${endStr}`, '_blank');
  };

  if (loading || !data) {
    return <div className="p-8 text-center text-[#BFBFBF] font-bold animate-pulse">LOADING ANALYTICS...</div>;
  }

  const summaryStats = [
    { label: 'Active Personnel', value: data.activePersonnel, icon: <Users size={18} /> },
    { label: 'RFID Issued', value: data.rfidIssued, icon: <BadgeCheck size={18} /> },
    { label: 'Pending Alerts', value: data.pendingAlerts, icon: <Shield size={18} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Human Resource Intelligence"
        description="Comprehensive workforce monitoring and access policy analytics."
        portalName="HR PORTAL"
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {summaryStats.map((stat, idx) => (
          <Card key={idx} className="hover:border-[#4680FF]/30 transition-all group">
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <div className="w-10 h-10 bg-[#F0F4FF] text-[#4680FF] rounded-xl flex items-center justify-center transition-transform group-hover:scale-110">
                      {stat.icon}
                   </div>
                   <span className="text-[9px] font-bold text-[#BFBFBF] uppercase tracking-widest">LIVE DATA</span>
                </div>
                <div>
                   <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">{stat.label}</p>
                   <p className="text-3xl font-bold font-sans text-[#262626] tracking-tight mt-1">{stat.value}</p>
                </div>
             </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Department Distribution */}
        <Card title="Department Distribution" description="Workforce allocation by operational department">
          <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.departmentStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {data.departmentStats.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend layout="vertical" align="right" verticalAlign="middle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Access Trends */}
        <Card title="Access Trends (7 Days)" description="System interaction vs Security alerts">
          <div className="h-[300px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8C8C8C' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8C8C8C' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="access" stroke="#4680FF" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="alerts" stroke="#FF4D4F" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Action Center */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-[#4680FF] rounded-none p-8 flex items-center justify-between text-white group cursor-pointer overflow-hidden relative" onClick={handleExportCsv}>
          <div className="relative z-10">
            <h3 className="text-xl font-bold uppercase tracking-tight">Export Attendance Logs</h3>
            <p className="text-sm opacity-80 mt-1">Generate validated CSV for Payroll/ERP integration</p>
          </div>
          <Download size={40} className="opacity-20 group-hover:opacity-100 transition-all transform group-hover:scale-110 relative z-10" />
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-all"></div>
        </div>

        <div className="border border-dashed border-[#DADADA] rounded-none p-8 flex items-center justify-between group hover:border-[#4680FF]/50 transition-all cursor-pointer">
          <div>
            <h3 className="text-xl font-bold text-[#262626] uppercase tracking-tight">Bulk Credential Audit</h3>
            <p className="text-sm text-[#8C8C8C] mt-1">Verify all active RFID tokens and security status</p>
          </div>
          <FileText size={40} className="text-[#F0F0F0] group-hover:text-[#4680FF]/20 transition-all" />
        </div>
      </div>
    </div>
  );
}
