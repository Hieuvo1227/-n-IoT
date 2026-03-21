'use client';

import React from 'react';

// ─────────────────────────────────────────────
//  Base Skeleton primitive
// ─────────────────────────────────────────────

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rect' | 'circle';
  animate?: 'pulse' | 'wave' | false;
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  variant = 'rect',
  animate = 'wave',
  width,
  height,
}) => {
  const baseClasses = 'relative overflow-hidden bg-gray-100';

  const animationClass =
    animate === 'pulse'
      ? 'animate-pulse'
      : animate === 'wave'
      ? 'skeleton-wave'
      : '';

  const variantClasses = {
    text: 'h-3 w-full rounded-sm',
    rect: 'rounded-none',
    circle: 'rounded-full',
  };

  const style: React.CSSProperties = {};
  if (width) style.width = typeof width === 'number' ? `${width}px` : width;
  if (height) style.height = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      className={`${baseClasses} ${animationClass} ${variantClasses[variant]} ${className}`}
      style={style}
      aria-hidden="true"
    />
  );
};

// ─────────────────────────────────────────────
//  SkeletonGroup
// ─────────────────────────────────────────────

export const SkeletonGroup: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return <div className={`space-y-3 ${className}`}>{children}</div>;
};

// ─────────────────────────────────────────────
//  SkeletonCard — mirrors a dashboard metric card
//  Icon box | label | large number | sub-label
// ─────────────────────────────────────────────

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`p-6 bg-white border border-[#F0F0F0] ${className}`}>
    {/* top row: icon + badge */}
    <div className="flex items-start justify-between mb-6">
      <Skeleton variant="rect" className="h-10 w-10" />
      <Skeleton variant="text" className="h-3 w-20" />
    </div>
    {/* number */}
    <Skeleton variant="text" className="h-8 w-24 mb-2" />
    {/* sub label */}
    <Skeleton variant="text" className="h-3 w-32" />
  </div>
);

// ─────────────────────────────────────────────
//  SkeletonTableRow — mirrors a table row
//  Pass `columns` to set how many cells to render
// ─────────────────────────────────────────────

interface SkeletonTableRowProps {
  columns?: number;
  className?: string;
}

export const SkeletonTableRow: React.FC<SkeletonTableRowProps> = ({
  columns = 5,
  className = '',
}) => (
  <tr className={`border-b border-[#F0F0F0] ${className}`}>
    {/* First cell: avatar + two-line text */}
    <td className="px-8 py-5">
      <div className="flex items-center space-x-3">
        <Skeleton variant="circle" className="h-10 w-10 shrink-0" />
        <div className="space-y-2 flex-1">
          <Skeleton variant="text" className="h-3 w-36" />
          <Skeleton variant="text" className="h-2 w-20" />
        </div>
      </div>
    </td>
    {/* Middle cells */}
    {Array.from({ length: columns - 2 }).map((_, i) => (
      <td key={i} className="px-8 py-5">
        <Skeleton variant="text" className={`h-3 ${i % 2 === 0 ? 'w-24' : 'w-16'}`} />
      </td>
    ))}
    {/* Last cell: action button skeleton */}
    <td className="px-8 py-5 text-right">
      <Skeleton variant="rect" className="h-8 w-16 ml-auto" />
    </td>
  </tr>
);
