'use client';

import React from 'react';

interface FormFieldProps {
  label: React.ReactNode;
  description?: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({ label, description, error, children, required, className = '' }) => {
  return (
    <div className={`space-y-1.5 mb-4 ${className}`}>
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

import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends InputProps {
  onGenerate?: () => void;
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className = '', onGenerate, ...props }, ref) => {
    const [show, setShow] = React.useState(false);

    return (
      <div className="relative group">
        <input
          ref={ref}
          type={show ? 'text' : 'password'}
          className={`w-full pl-4 pr-12 py-2.5 bg-gray-50 border border-gray-100 focus:ring-2 focus:ring-[#4680FF]/20 focus:bg-white focus:outline-none transition-all font-medium text-sm ${className}`}
          {...props}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
          {onGenerate && (
            <button
               type="button"
               onClick={onGenerate}
               className="p-1.5 text-[#8C8C8C] hover:text-[#4680FF] hover:bg-blue-50 rounded-lg transition-all"
               title="Tạo mật khẩu ngẫu nhiên"
            >
               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2v6h-6"></path><path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path><path d="M3 22v-6h6"></path><path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path></svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="p-1.5 text-[#BFBFBF] hover:text-[#262626] transition-colors"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>
    );
  }
);
PasswordInput.displayName = 'PasswordInput';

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

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className = '', label, ...props }, ref) => {
    return (
      <label className="flex items-center space-x-3 cursor-pointer group">
        <div className="relative flex items-center">
          <input
            type="checkbox"
            ref={ref}
            className={`
              peer h-5 w-5 cursor-pointer appearance-none border border-gray-200 bg-gray-50 
              checked:bg-[#4680FF] checked:border-[#4680FF] transition-all 
              focus:ring-2 focus:ring-[#4680FF]/20 focus:outline-none rounded-none
              ${className}
            `}
            {...props}
          />
          <svg
            className="absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="3.5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        {label && (
          <span className="text-sm font-bold text-gray-600 group-hover:text-[#4680FF] transition-colors uppercase tracking-tight">
            {label}
          </span>
        )}
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export const Switch: React.FC<SwitchProps> = ({ checked, onChange, label, disabled = false }) => {
  return (
    <label className={`flex items-center space-x-3 ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} group`}>
      <div 
        onClick={() => !disabled && onChange(!checked)}
        className={`
          relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-none border-2 border-transparent 
          transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#4680FF]/20 
          ${checked ? 'bg-[#4680FF]' : 'bg-gray-200'}
        `}
      >
        <span
          aria-hidden="true"
          className={`
            pointer-events-none inline-block h-5 w-5 transform bg-white shadow ring-0 
            transition duration-200 ease-in-out rounded-none
            ${checked ? 'translate-x-5' : 'translate-x-0'}
          `}
        />
      </div>
      {label && (
        <span className="text-sm font-bold text-gray-600 group-hover:text-[#262626] transition-colors uppercase tracking-tight">
          {label}
        </span>
      )}
    </label>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', error, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={`w-full px-4 py-2.5 bg-gray-50 border ${
          error ? 'border-red-300 focus:ring-red-500' : 'border-gray-100 focus:ring-blue-500'
        } rounded-none text-sm focus:outline-none focus:ring-2 focus:bg-white transition-all font-medium ${className}`}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
