'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { AlertTriangle, Info, CheckCircle, AlertCircle, X } from 'lucide-react';
import { Button } from './Button';

interface ConfirmOptions {
  title?: string;
  message: string;
  type?: 'info' | 'warning' | 'danger' | 'success';
  confirmText?: string;
  cancelText?: string;
}

interface ConfirmContextType {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  alert: (options: ConfirmOptions | string) => Promise<void>;
}

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined);

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used within a ConfirmProvider');
  return context;
};

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions & { isAlert?: boolean }>({ message: '' });
  const resolver = useRef<(value: boolean | PromiseLike<boolean>) => void>();

  const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
    setOptions({ ...opts, isAlert: false });
    setIsOpen(true);
    return new Promise((res) => {
      resolver.current = res;
    });
  }, []);

  const alert = useCallback((opts: ConfirmOptions | string): Promise<void> => {
    const finalOptions = typeof opts === 'string' ? { message: opts } : opts;
    setOptions({ ...finalOptions, isAlert: true });
    setIsOpen(true);
    return new Promise((res) => {
      resolver.current = () => res();
    });
  }, []);

  const handleConfirm = () => {
    setIsOpen(false);
    resolver.current?.(true);
  };

  const handleCancel = () => {
    setIsOpen(false);
    resolver.current?.(false);
  };

  const getIcon = () => {
    switch (options.type) {
      case 'warning': return <AlertTriangle className="text-amber-500" size={32} />;
      case 'danger': return <AlertCircle className="text-red-500" size={32} />;
      case 'success': return <CheckCircle className="text-emerald-500" size={32} />;
      default: return <Info className="text-[#4680FF]" size={32} />;
    }
  };

  const getPrimaryColor = () => {
    switch (options.type) {
      case 'danger': return 'bg-red-500 hover:bg-red-600 shadow-red-200';
      case 'success': return 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-200';
      case 'warning': return 'bg-amber-500 hover:bg-amber-600 shadow-amber-200';
      default: return 'bg-[#4680FF] hover:bg-[#004AEB] shadow-[#4680FF]/20';
    }
  };

  return (
    <ConfirmContext.Provider value={{ confirm, alert }}>
      {children}
      {isOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white rounded-none shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-[#F0F0F0] relative">
            <div className="absolute top-0 left-0 w-full h-1.5 opacity-20" style={{ backgroundColor: options.type === 'danger' ? '#ef4444' : options.type === 'warning' ? '#f59e0b' : options.type === 'success' ? '#10b981' : '#4680FF' }} />
            
            <div className="p-8">
              <div className="flex items-start space-x-5">
                <div className="shrink-0 p-3 bg-gray-50 rounded-none border border-gray-100">
                  {getIcon()}
                </div>
                <div className="space-y-2 flex-1 pt-1">
                  <h3 className="text-sm font-bold font-sans text-gray-900 uppercase tracking-widest">{options.title || (options.isAlert ? 'Thông báo Hệ thống' : 'Xác nhận Hành động')}</h3>
                  <p className="text-[13px] font-bold text-gray-500 leading-relaxed italic">{options.message}</p>
                </div>
              </div>
            </div>

            <div className="px-8 py-6 bg-gray-50/50 border-t border-gray-100 flex items-center justify-end space-x-4">
              {!options.isAlert && (
                <button 
                  onClick={handleCancel}
                  className="px-6 py-3 text-[10px] font-bold font-sans uppercase tracking-widest text-gray-400 hover:text-gray-900 transition-colors"
                >
                  {options.cancelText || 'Hủy bỏ'}
                </button>
              )}
              <Button 
                onClick={handleConfirm}
                className={`h-12 px-8 rounded-none text-[10px] font-bold font-sans uppercase tracking-widest text-white shadow-lg transition-all active:scale-95 ${getPrimaryColor()}`}
              >
                {options.confirmText || 'Xác nhận'}
              </Button>
            </div>
            
            <button 
              onClick={handleCancel}
              className="absolute top-4 right-4 p-2 text-gray-300 hover:text-gray-500 transition-colors rounded-none"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};
