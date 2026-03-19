'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rect' | 'circle';
  animate?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({ 
  className = '', 
  variant = 'rect',
  animate = true
}) => {
  const baseClasses = 'bg-gray-100 border border-gray-100/50';
  const animationClass = animate ? 'animate-pulse' : '';
  
  const variantClasses = {
    text: 'h-3 w-full rounded-none',
    rect: 'h-full w-full rounded-none',
    circle: 'h-10 w-10 rounded-full',
  };

  return (
    <div 
      className={`
        ${baseClasses} 
        ${animationClass} 
        ${variantClasses[variant]} 
        ${className}
      `}
    />
  );
};

export const SkeletonGroup: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
  children, 
  className = '' 
}) => {
  return (
    <div className={`space-y-3 ${className}`}>
      {children}
    </div>
  );
};
