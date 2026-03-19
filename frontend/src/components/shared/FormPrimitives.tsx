'use client';

import React from 'react';

interface FormFieldProps {
  label: string;
  description?: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
}

export const FormField: React.FC<FormFieldProps> = ({ label, description, error, children, required }) => {
  return (
    <div className="space-y-1.5 mb-4">
      <div>
        <label className="text-sm font-bold text-gray-700 ml-1 flex items-center">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
        {description && <p className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-tight">{description}</p>}
      </div>
      {children}
      {error && <p className="text-xs font-bold text-red-500 ml-1 animate-in slide-in-from-top-1">{error}</p>}
    </div>
  );
};

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`w-full px-4 py-2.5 bg-gray-50 border ${
          error ? 'border-red-300 focus:ring-red-500' : 'border-gray-100 focus:ring-blue-500'
        } rounded-none text-sm focus:outline-none focus:ring-2 focus:bg-white transition-all font-medium ${className}`}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = '', error, children, ...props }, ref) => {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={`w-full px-4 py-2.5 bg-gray-50 border ${
            error ? 'border-red-300 focus:ring-red-500' : 'border-gray-100 focus:ring-blue-500'
          } rounded-none text-sm focus:outline-none focus:ring-2 focus:bg-white transition-all font-medium appearance-none ${className}`}
          {...props}
        >
          {children}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-gray-400">
          <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
            <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
          </svg>
        </div>
      </div>
    );
  }
);
Select.displayName = 'Select';
