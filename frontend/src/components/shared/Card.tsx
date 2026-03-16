import React from 'react';

interface CardProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, description, children, className = '', footer }) => {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden ${className}`}>
      {(title || description) && (
        <div className="px-6 py-5 border-b border-gray-50 bg-gradient-to-r from-white to-gray-50">
          {title && <h3 className="text-lg font-bold text-gray-900 leading-tight">{title}</h3>}
          {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
        </div>
      )}
      <div className="p-6">
        {children}
      </div>
      {footer && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
          {footer}
        </div>
      )}
    </div>
  );
};
