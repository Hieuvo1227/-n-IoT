"use client";

import { useEffect, useRef, useState } from 'react';
import { getSocket, disconnectSocket } from '@/lib/socket-client';
import {
  Activity,
  ShieldAlert,
  CheckCircle,
  XCircle,
  Wifi,
  WifiOff,
  AlertTriangle,
  X,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────────────

interface LiveFeedEvent {
  id: string;
  user_id: string | null;
  user_name: string | null;
  device_id: string;
  zone_name: string | null;
  status: 'GRANTED' | 'DENIED';
  deny_reason?: string;
  risk_score: number;
  timestamp: string;
}

interface CriticalAlert {
  user_id: string | null;
  device_id: string;
  zone_name: string | null;
  risk_score: number;
  factors: { type: string; score: number; detail?: string }[];
  timestamp: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function riskBadge(score: number) {
  if (score >= 75) return 'bg-red-100 text-red-700';
  if (score >= 40) return 'bg-yellow-100 text-yellow-700';
  return 'bg-green-100 text-green-700';
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleTimeString('vi-VN');
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function LiveMonitorPage() {
  const [events, setEvents] = useState<LiveFeedEvent[]>([]);
  const [alert, setAlert] = useState<CriticalAlert | null>(null);
  const [connected, setConnected] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const socket = getSocket();

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    // ── live-feed handler ──
    socket.on('live-feed', (data: Omit<LiveFeedEvent, 'id'>) => {
      const event: LiveFeedEvent = {
        ...data,
        id: crypto.randomUUID(),
      };
      // Prepend mới nhất lên đầu, giữ tối đa 100 events
      setEvents((prev) => [event, ...prev].slice(0, 100));
    });

    // ── critical-alert handler ──
    socket.on('critical-alert', (data: CriticalAlert) => {
      setAlert(data);
    });

    return () => {
      socket.off('live-feed');
      socket.off('critical-alert');
      socket.off('connect');
      socket.off('disconnect');
      disconnectSocket();
    };
  }, []);

  return (
    <div className="relative">
      {/* ── Critical Alert Popup ── */}
      {alert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="relative w-full max-w-md mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden animate-pulse-border">
            {/* Red top bar */}
            <div className="h-2 bg-red-600 animate-[pulse_0.8s_ease-in-out_infinite]" />

            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-red-100 rounded-full shrink-0 animate-[bounce_1s_ease-in-out_infinite]">
                  <ShieldAlert className="h-8 w-8 text-red-600" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-red-700">⚠ CRITICAL ALERT</h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Phát hiện truy cập rủi ro cao tại{' '}
                    <span className="font-semibold">{alert.zone_name ?? 'Unknown Zone'}</span>
                  </p>

                  {/* Risk score */}
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-sm text-gray-500">Risk Score:</span>
                    <span className="text-2xl font-black text-red-600">{alert.risk_score}</span>
                    <span className="text-sm text-gray-400">/ 100</span>
                  </div>

                  {/* Factors */}
                  {alert.factors.length > 0 && (
                    <ul className="mt-3 space-y-1">
                      {alert.factors.map((f, i) => (
                        <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                          <AlertTriangle className="h-3 w-3 text-red-400 mt-0.5 shrink-0" />
                          <span>
                            <strong>{f.type}</strong>
                            {f.detail ? ` — ${f.detail}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="mt-3 text-xs text-gray-400">
                    {formatTime(alert.timestamp)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setAlert(null)}
                className="mt-5 w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <X className="h-4 w-4" />
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Page Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg">
            <Activity className="h-6 w-6 text-green-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Live Monitor</h1>
            <p className="text-sm text-gray-500">Sự kiện quẹt thẻ theo thời gian thực.</p>
          </div>
        </div>
        {/* Connection badge */}
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
            connected
              ? 'bg-green-50 text-green-700'
              : 'bg-gray-100 text-gray-500'
          }`}
        >
          {connected ? (
            <>
              <Wifi className="h-4 w-4" />
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              Live
            </>
          ) : (
            <>
              <WifiOff className="h-4 w-4" />
              Disconnected
            </>
          )}
        </div>
      </div>

      {/* ── Event Feed ── */}
      <div
        ref={feedRef}
        className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
      >
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-400">
            <Activity className="h-10 w-10" />
            <p className="text-sm">Đang chờ sự kiện từ thiết bị...</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors"
              >
                {/* Status icon */}
                <div className="shrink-0">
                  {ev.status === 'GRANTED' ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                </div>

                {/* Main info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {ev.user_name ?? 'Unknown User'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {ev.zone_name ?? 'Unknown Zone'}
                    {ev.deny_reason && (
                      <span className="ml-2 text-red-400">· {ev.deny_reason}</span>
                    )}
                  </p>
                </div>

                {/* Risk score */}
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${riskBadge(ev.risk_score)}`}
                >
                  Risk: {ev.risk_score}
                </span>

                {/* Timestamp */}
                <span className="text-xs text-gray-400 shrink-0 tabular-nums">
                  {formatTime(ev.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
