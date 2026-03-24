"use client";

import useSWR from 'swr';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Shield,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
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
import apiClient from '@/lib/api-client';

// ─── Fetcher ─────────────────────────────────────────────────────────────────

const fetcher = (url: string) => apiClient.get(url).then((res) => res.data);

// ─── Components ──────────────────────────────────────────────────────────────

function KpiCard({
  title,
  value,
  trend,
  trendUp,
  icon: Icon,
  colorClass,
  bgColorClass,
  loading,
}: {
  title: string;
  value: string | number;
  trend: string;
  trendUp?: boolean;
  icon: any;
  colorClass: string;
  bgColorClass: string;
  loading?: boolean;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-start justify-between">
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
        {loading ? (
          <div className="h-9 w-24 bg-gray-100 animate-pulse rounded-lg mb-2" />
        ) : (
          <h3 className="text-3xl font-bold text-gray-900 mb-2">{value}</h3>
        )}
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

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatLastUpdated(date: Date): string {
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 5) return 'Vừa cập nhật';
  if (diff < 60) return `${diff} giây trước`;
  return `${Math.floor(diff / 60)} phút trước`;
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data, isLoading } = useSWR('/stats/overview', fetcher, {
    refreshInterval: 30_000, // Tự làm mới mỗi 30 giây
    keepPreviousData: true,
  });

  // Thời gian last updated (cập nhật mỗi lần SWR revalidate)
  const lastUpdated = new Date();

  // Dữ liệu biểu đồ từ API hoặc fallback rỗng
  const trafficData: { name: string; access: number; alerts: number }[] =
    data?.trends ?? [];

  // Dữ liệu pie chart từ departmentStats nếu có
  const riskData =
    data?.departmentStats?.length > 0
      ? data.departmentStats.slice(0, 3).map((d: any, i: number) => ({
          name: d.name,
          value: Number(d.value),
          color: ['#10b981', '#f59e0b', '#ef4444'][i],
        }))
      : [
          { name: 'Truy cập hợp lệ', value: data?.todayEntries ?? 0, color: '#10b981' },
          { name: 'Cảnh báo', value: data?.pendingAlerts ?? 0, color: '#ef4444' },
          { name: 'Thiết bị online', value: data?.onlineDevices ?? 0, color: '#f59e0b' },
        ];

  const totalPie = riskData.reduce((s: number, d: any) => s + d.value, 0);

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
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Clock className="h-4 w-4" />
          )}
          <span>{isLoading ? 'Đang tải...' : formatLastUpdated(lastUpdated)}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KpiCard
          title="Lượt vào hành lệ hôm nay"
          value={data?.todayEntries?.toLocaleString() ?? '—'}
          trend="Dữ liệu thực"
          icon={Activity}
          colorClass="text-blue-600"
          bgColorClass="bg-blue-50"
          loading={isLoading}
        />
        <KpiCard
          title="Cảnh báo đang chờ xử lý"
          value={data?.pendingAlerts ?? '—'}
          trend={data?.pendingAlerts > 0 ? 'Cần xử lý ngay' : 'Hệ thống an toàn'}
          trendUp={data?.pendingAlerts === 0}
          icon={AlertTriangle}
          colorClass="text-red-600"
          bgColorClass="bg-red-50"
          loading={isLoading}
        />
        <KpiCard
          title="Thiết bị IoT offline"
          value={
            data
              ? `${data.totalDevices - data.onlineDevices}/${data.totalDevices}`
              : '—'
          }
          trend={
            data?.onlineDevices === data?.totalDevices
              ? 'Tất cả online'
              : `${data?.onlineDevices ?? 0} đang kết nối`
          }
          icon={Cpu}
          colorClass="text-yellow-600"
          bgColorClass="bg-yellow-50"
          loading={isLoading}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart - Traffic 7 ngày */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-900">Lưu lượng 7 ngày qua</h2>
            <p className="text-sm text-gray-500">Lượng truy cập hợp lệ và cảnh báo theo ngày</p>
          </div>
          <div className="flex-1 min-h-[300px]">
            {isLoading ? (
              <div className="h-full bg-gray-50 animate-pulse rounded-lg" />
            ) : trafficData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                Chưa có dữ liệu truy cập
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={trafficData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis
                    dataKey="name"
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
                    name="Truy cập hợp lệ"
                    dataKey="access"
                    fill="#3B82F6"
                    radius={[4, 4, 0, 0]}
                    barSize={28}
                  />
                  <Bar
                    name="Cảnh báo / Từ chối"
                    dataKey="alerts"
                    fill="#EF4444"
                    radius={[4, 4, 0, 0]}
                    barSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Donut Chart - Risk Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-900">Tổng quan hệ thống</h2>
            <p className="text-sm text-gray-500">Số liệu theo thời gian thực</p>
          </div>
          <div className="flex-1 min-h-[300px] flex items-center justify-center relative">
            {isLoading ? (
              <div className="h-full w-full bg-gray-50 animate-pulse rounded-full mx-auto" style={{ maxWidth: 200, maxHeight: 200 }} />
            ) : (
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
                    {riskData.map((entry: any, index: number) => (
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
                    formatter={(value) => (
                      <span className="text-sm font-medium text-gray-700 ml-1">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}

            {/* Center Label */}
            {!isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                <span className="text-3xl font-bold font-sans text-gray-900">
                  {totalPie.toLocaleString()}
                </span>
                <span className="text-xs text-gray-500 font-medium">Tổng sự kiện</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
