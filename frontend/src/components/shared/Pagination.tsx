'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage = 10,
}) => {
  if (totalPages <= 1) return null;

  const renderPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      // Handle start ellipsis
      if (currentPage > 3) {
        pages.push('...');
      }

      // Calculate middle window
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      // Add middle pages
      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) {
          pages.push(i);
        }
      }

      // Handle end ellipsis
      if (currentPage < totalPages - 2) {
        pages.push('...');
      }

      // Always show last page
      if (!pages.includes(totalPages)) {
        pages.push(totalPages);
      }
    }

    return pages.map((page, index) => (
      <button
        key={`page-${index}`}
        onClick={() => typeof page === 'number' ? onPageChange(page) : null}
        disabled={typeof page !== 'number'}
        className={`w-10 h-10 rounded-xl font-sans text-xs font-bold transition-all border flex items-center justify-center ${
          typeof page !== 'number'
            ? 'bg-transparent border-transparent text-[#BFBFBF] cursor-default'
            : currentPage === page
            ? 'bg-[#4680FF] border-[#4680FF] text-white shadow-lg shadow-[#4680FF]/25'
            : 'bg-white border-[#F0F0F0] text-[#8C8C8C] hover:border-[#4680FF]/30 hover:text-[#4680FF]'
        }`}
      >
        {page === '...' ? <MoreHorizontal size={14} /> : page}
      </button>
    ));
  };

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems || 0);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
      {totalItems !== undefined && (
        <p className="text-[10px] font-bold font-sans text-[#BFBFBF] uppercase tracking-widest">
          Hiển thị <span className="text-[#262626]">{startItem}-{endItem}</span> trên tổng số <span className="text-[#262626]">{totalItems}</span> bản ghi
        </p>
      )}

      <div className="flex items-center space-x-2">
        <button
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="w-10 h-10 rounded-xl bg-white border border-[#F0F0F0] text-[#BFBFBF] flex items-center justify-center hover:border-[#4680FF]/30 hover:text-[#4680FF] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="flex items-center space-x-2">
          {renderPageNumbers()}
        </div>

        <button
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="w-10 h-10 rounded-xl bg-white border border-[#F0F0F0] text-[#BFBFBF] flex items-center justify-center hover:border-[#4680FF]/30 hover:text-[#4680FF] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
