'use client';

import React from 'react';

type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({ 
  children, 
  variant = 'neutral', 
  className = '',
  dot = false
}) => {
  const variants: Record<BadgeVariant, string> = {
    success: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    danger: 'bg-red-50 text-red-600 border-red-100',
    warning: 'bg-amber-50 text-amber-600 border-amber-100',
    info: 'bg-blue-50 text-[#4680FF] border-blue-100',
    neutral: 'bg-gray-50 text-gray-500 border-gray-100',
  };

  const dotColors: Record<BadgeVariant, string> = {
    success: 'bg-emerald-500',
    danger: 'bg-red-500',
    warning: 'bg-amber-500',
    info: 'bg-[#4680FF]',
    neutral: 'bg-gray-400',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-none border text-[10px] font-bold font-sans uppercase tracking-widest ${variants[variant]} ${className}`}>
      {dot && <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${dotColors[variant]}`} />}
      {children}
    </span>
  );
};
