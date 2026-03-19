"use client";

import {
  Activity,
  AlertTriangle,
  Cpu,
  Shield,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

// ─── Mock Data ──────────────────────────────────────────────────────────────

const trafficData = [
  { time: '06:00', swipes: 45 },
  { time: '07:00', swipes: 120 },
  { time: '08:00', swipes: 350 }, // Rush hour
  { time: '09:00', swipes: 280 },
  { time: '10:00', swipes: 90 },
  { time: '11:00', swipes: 110 },
  { time: '12:00', swipes: 210 }, // Lunch
  { time: '13:00', swipes: 180 },
  { time: '14:00', swipes: 80 },
  { time: '15:00', swipes: 85 },
  { time: '16:00', swipes: 110 },
  { time: '17:00', swipes: 320 }, // Off work
  { time: '18:00', swipes: 150 },
  { time: '19:00', swipes: 60 },
];

const riskData = [
  { name: 'LOW RISK', value: 850, color: '#10b981' }, // Emerald 500
  { name: 'MEDIUM RISK', value: 120, color: '#f59e0b' }, // Amber 500
  { name: 'HIGH RISK', value: 30, color: '#ef4444' }, // Red 500
];

// ─── Components ──────────────────────────────────────────────────────────────

function KpiCard({
  title,
  value,
  trend,
  trendUp,
  icon: Icon,
  colorClass,
  bgColorClass,
}: {
  title: string;
  value: string | number;
  trend: string;
  trendUp?: boolean;
  icon: any;
  colorClass: string;
  bgColorClass: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-gray-900 mb-2">{value}</h3>
        <div className="flex items-center gap-1.5 mt-2 text-sm">
          {trendUp !== undefined && (
            <span
              className={`flex items-center font-medium ${
                trendUp ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {trendUp ? (
                <ArrowUpRight className="h-4 w-4 mr-0.5" />
              ) : (
                <ArrowDownRight className="h-4 w-4 mr-0.5" />
              )}
              {trend}
            </span>
          )}
          {trendUp === undefined && (
            <span className="text-gray-500 font-medium">{trend}</span>
          )}
          <span className="text-gray-400">so với hôm qua</span>
        </div>
      </div>
      <div className={`p-3 rounded-xl ${bgColorClass}`}>
        <Icon className={`h-6 w-6 ${colorClass}`} />
      </div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="h-6 w-6 text-blue-600" />
            Security Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Tổng quan hệ thống phân quyền và giám sát an ninh tòa nhà.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500 bg-white px-4 py-2 rounded-lg border border-gray-100 shadow-sm">
          <Clock className="h-4 w-4" />
          <span>Last updated: Just now</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KpiCard
          title="Total Swipes Today"
          value="2,184"
          trend="12.5%"
          trendUp={true}
          icon={Activity}
          colorClass="text-blue-600"
          bgColorClass="bg-blue-50"
        />
        <KpiCard
          title="Active Alerts"
          value="3"
          trend="-2"
          trendUp={true} // Ít alert hơn là tốt (màu xanh)
          icon={AlertTriangle}
          colorClass="text-red-600"
          bgColorClass="bg-red-50"
        />
        <KpiCard
          title="Offline Devices"
          value="1"
          trend="Không thay đổi"
          icon={Cpu}
          colorClass="text-yellow-600"
          bgColorClass="bg-yellow-50"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart - Traffic */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-900">Traffic bởi khung giờ</h2>
            <p className="text-sm text-gray-500">Lưu lượng quẹt thẻ ra/vào hôm nay</p>
          </div>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trafficData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#F3F4F6' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    fontWeight: 500,
                  }}
                />
                <Bar
                  dataKey="swipes"
                  fill="#3B82F6"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart - Risk Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-900">Risk Distribution</h2>
            <p className="text-sm text-gray-500">Phân bố mức độ rủi ro (30 ngày)</p>
          </div>
          <div className="flex-1 min-h-[300px] flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    fontWeight: 500,
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconType="circle"
                  formatter={(value, entry: any) => (
                    <span className="text-sm font-medium text-gray-700 ml-1">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Center Label for Donut */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
              <span className="text-3xl font-bold font-sans text-gray-900">1,000</span>
              <span className="text-xs text-gray-500 font-medium">Total Events</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
