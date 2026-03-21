'use client';

import React, { useState, useEffect } from 'react';
import { Bell, Check, Trash2, ShieldAlert, History, Info } from 'lucide-react';
import { useAuth } from '@/modules/auth/AuthContext';
import { io } from 'socket.io-client';
import apiClient from '@/lib/api-client';

interface Notification {
  _id: string;
  title: string;
  message: string;
  createdAt: string;
  level: 'CRITICAL' | 'WARNING' | 'INFO';
  read: boolean;
}

export const NotificationDropdown: React.FC = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

  useEffect(() => {
    if (!user) return;

    // Fetch existing
    const fetchNotifications = async () => {
      try {
        const { data } = await apiClient.get('/notifications');
        setNotifications(data);
      } catch (err) {
        console.error('Failed to sync notifications.');
      }
    };
    fetchNotifications();

    // WebSocket Listen
    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001', {
      auth: { userId: user.id }
    });

    socket.on('new-notification', (notif: Notification) => {
      setNotifications(prev => [notif, ...prev.slice(0, 19)]);
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const getLevelStyle = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'bg-red-50 text-red-600 border-red-100';
      case 'WARNING': return 'bg-amber-50 text-amber-600 border-amber-100';
      default: return 'bg-blue-50 text-[#4680FF] border-blue-100';
    }
  };

  const markAllAsRead = async () => {
    try {
      await apiClient.patch('/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    } catch (err) {
      console.error('Sync failed.');
    }
  };

  const markRead = async (id: string) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n._id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error('Update failed.');
    }
  };

  const handleNotificationClick = (n: Notification) => {
    if (!n.read) markRead(n._id);
    setSelectedNotification(n);
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`p-3 rounded-none transition-all relative group ${isOpen ? 'bg-[#E9F0FF] text-[#4680FF]' : 'text-[#8C8C8C] hover:text-[#4680FF] hover:bg-[#E9F0FF]'}`}
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-2.5 right-2.5 w-4 h-4 bg-red-500 border-2 border-white rounded-none text-[8px] font-bold font-sans text-white flex items-center justify-center shadow-sm">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-4 w-[400px] bg-white rounded-none shadow-2xl shadow-gray-200 border border-[#F0F0F0] z-50 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="p-6 bg-[#F8F9FA] border-b border-[#F0F0F0] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold font-sans text-[#262626] uppercase tracking-tight italic">Thông báo <span className="text-[#4680FF]">Trực tiếp</span></h2>
                <p className="text-[9px] font-bold text-[#8C8C8C] uppercase tracking-widest mt-1">Cảnh báo an ninh & nhân sự v1.0</p>
              </div>
              <button 
                onClick={markAllAsRead}
                className="text-[9px] font-bold font-sans text-[#4680FF] hover:underline uppercase tracking-widest bg-white px-3 py-1.5 rounded-none border border-[#4680FF]/10"
              >
                Xóa tất cả
              </button>
            </div>

            <div className="max-h-[450px] overflow-y-auto p-4 space-y-3 custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="py-20 text-center opacity-30">
                  <Bell size={48} className="mx-auto mb-4" />
                  <p className="text-[10px] font-bold font-sans uppercase tracking-widest">Chưa có thông báo mới</p>
                </div>
              ) : (
                notifications.map(n => (
                  <div 
                    key={n._id} 
                    onClick={() => handleNotificationClick(n)}
                    className={`group p-4 rounded-none border transition-all cursor-pointer relative ${n.read ? 'bg-white border-[#F8F9FA]' : 'bg-[#F0F4FF]/40 border-[#4680FF]/20 shadow-sm'}`}
                  >
                    {!n.read && <div className="absolute top-4 right-4 h-2 w-2 bg-[#4680FF] rounded-none animate-pulse" />}
                    
                    <div className="flex items-start space-x-4">
                      <div className={`p-3 rounded-none border ${getLevelStyle(n.level)}`}>
                        {n.level === 'CRITICAL' ? <ShieldAlert size={18} /> : n.level === 'WARNING' ? <History size={18} /> : <Info size={18} />}
                      </div>
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="text-[11px] font-bold font-sans text-[#262626] uppercase truncate pr-2">{n.title}</h4>
                          <span className="text-[8px] font-bold text-[#BFBFBF] uppercase whitespace-nowrap">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-[10px] font-bold text-[#8C8C8C] leading-relaxed line-clamp-2">{n.message}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 bg-white border-t border-[#F0F0F0] flex justify-center">
                <button className="text-[9px] font-bold font-sans text-[#BFBFBF] uppercase tracking-[0.4em] hover:text-[#4680FF] transition-all">
                  Hết danh sách
                </button>
            </div>
          </div>
        </>
      )}

      {/* Chi tiết thông báo Modal */}
      {selectedNotification && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-300">
           <div className="fixed inset-0 bg-[#000000]/40 backdrop-blur-sm" onClick={() => setSelectedNotification(null)} />
           <div className="relative w-full max-w-md bg-white rounded-none shadow-2xl border border-[#F0F0F0] overflow-hidden animate-in zoom-in-95 duration-300">
              <div className={`h-1.5 w-full ${
                 selectedNotification.level === 'CRITICAL' ? 'bg-red-500' : selectedNotification.level === 'WARNING' ? 'bg-amber-500' : 'bg-[#4680FF]'
              }`} />
              
              <div className="p-8 space-y-6">
                 <div className="flex items-start justify-between">
                    <div className="space-y-1">
                       <p className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">
                          {new Date(selectedNotification.createdAt).toLocaleString()}
                       </p>
                       <h3 className="text-xl font-bold text-[#262626] italic tracking-tight">{selectedNotification.title}</h3>
                    </div>
                    <div className={`p-3 rounded-none border ${getLevelStyle(selectedNotification.level)}`}>
                       {selectedNotification.level === 'CRITICAL' ? <ShieldAlert size={20} /> : selectedNotification.level === 'WARNING' ? <History size={20} /> : <Info size={20} />}
                    </div>
                 </div>

                 <div className="p-6 bg-[#F8F9FA] rounded-none border border-[#F0F0F0]">
                    <p className="text-sm font-bold text-[#262626] leading-relaxed whitespace-pre-wrap">
                       {selectedNotification.message}
                    </p>
                 </div>

                 <button 
                   onClick={() => setSelectedNotification(null)}
                   className="w-full h-12 bg-[#262626] text-white text-[10px] font-bold uppercase tracking-widest hover:bg-[#4680FF] transition-all"
                 >
                    Đóng cửa sổ
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
