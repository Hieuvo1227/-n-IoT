import React from 'react';
import { DesignTokens } from '@/styles/DesignTokens';

interface CardProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ title, description, children, className = '', footer, onClick }) => {
  return (
    <div 
      className={`bg-white rounded-none border border-[#F0F0F0] overflow-hidden transition-all duration-300 hover:shadow-md ${className}`}
      style={{ boxShadow: DesignTokens.shadows.xs }}
      onClick={onClick}
    >
      {(title || description) && (
        <div className="px-5 py-4 border-b border-[#F0F0F0]">
          {title && <h3 className="text-[13px] font-bold font-sans text-[#262626] tracking-tight">{title}</h3>}
          {description && <p className="mt-1 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">{description}</p>}
        </div>
      )}
      <div className="p-5">
        {children}
      </div>
      {footer && (
        <div className="px-5 py-3 bg-[#F8F9FA] border-t border-[#F0F0F0]">
          {footer}
        </div>
      )}
    </div>
  );
};
