"use client";

import { useEffect, useState } from 'react';
import { Device } from '@/lib/types';
import apiClient from '@/lib/api-client';
import { MonitorSmartphone, Loader2, AlertCircle, Wifi, WifiOff } from 'lucide-react';

const RISK_BADGE: Record<string, string> = {
  LOW: 'bg-green-50 text-green-700',
  MEDIUM: 'bg-yellow-50 text-yellow-700',
  HIGH: 'bg-red-50 text-red-700',
};

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await apiClient.get<Device[]>('/devices');
        setDevices(res.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Không thể kết nối tới server. Hãy chắc chắn backend đang chạy.');
      } finally {
        setLoading(false);
      }
    };
    fetchDevices();
  }, []);

  return (
    <div>
      {/* Page Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-100 rounded-lg">
          <MonitorSmartphone className="h-6 w-6 text-indigo-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Devices</h1>
          <p className="text-sm text-gray-500">Quản lý thiết bị ESP32 kiểm soát cửa.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-400">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            <p className="text-sm">Đang tải danh sách thiết bị...</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <AlertCircle className="h-10 w-10 text-red-400" />
            <p className="text-sm text-red-500 font-medium">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && devices.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 gap-2 text-gray-400">
            <MonitorSmartphone className="h-10 w-10" />
            <p className="text-sm">Chưa có thiết bị nào được đăng ký.</p>
          </div>
        )}

        {/* Data Table */}
        {!loading && !error && devices.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  {['Tên thiết bị', 'MAC Address', 'Zone', 'Mức rủi ro', 'Trạng thái'].map((h) => (
                    <th
                      key={h}
                      className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-50">
                {devices.map((device) => (
                  <tr key={device.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                          <MonitorSmartphone className="h-4 w-4 text-indigo-600" />
                        </div>
                        <span className="text-sm font-medium text-gray-800">{device.device_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">
                      {device.mac_address}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {device.zone?.zone_name ?? '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {device.zone ? (
                        <span
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            RISK_BADGE[device.zone.risk_level] ?? 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {device.zone.risk_level}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {device.status === 'ONLINE' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700">
                          <Wifi className="h-3 w-3" /> Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                          <WifiOff className="h-3 w-3" /> Offline
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
