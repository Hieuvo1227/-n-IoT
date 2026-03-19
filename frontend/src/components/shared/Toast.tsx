'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastOptions {
  title: string;
  message: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
}

interface ToastContextType {
  toast: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(({ title, message, variant = 'info', duration = 3000 }: ToastOptions) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast = { id, title, message, variant, duration };
    
    setToasts((prev) => [...prev, newToast]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  const getIcon = (variant: ToastVariant) => {
    switch (variant) {
      case 'success': return <CheckCircle className="text-emerald-500" size={18} />;
      case 'error': return <AlertCircle className="text-red-500" size={18} />;
      default: return <Info className="text-[#4680FF]" size={18} />;
    }
  };

  const getBorderColor = (variant: ToastVariant) => {
    switch (variant) {
      case 'success': return 'border-l-emerald-500';
      case 'error': return 'border-l-red-500';
      default: return 'border-l-[#4680FF]';
    }
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      
      {/* Toast Container */}
      <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-3 pointer-events-none">
        {toasts.map((t) => (
          <div 
            key={t.id}
            className={`
              w-80 bg-white border border-gray-100 border-l-4 ${getBorderColor(t.variant || 'info')} 
              shadow-2xl p-4 flex items-start space-x-4 pointer-events-auto
              animate-in slide-in-from-right-10 duration-300
            `}
          >
            <div className="shrink-0 mt-0.5">
              {getIcon(t.variant || 'info')}
            </div>
            <div className="flex-1 space-y-1">
              <h4 className="text-[11px] font-bold font-sans text-gray-900 uppercase tracking-widest">{t.title}</h4>
              <p className="text-[11px] font-bold text-gray-500 leading-tight italic">{t.message}</p>
            </div>
            <button 
              onClick={() => removeToast(t.id)}
              className="text-gray-300 hover:text-gray-500 transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
