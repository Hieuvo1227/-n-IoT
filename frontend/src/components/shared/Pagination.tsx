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
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, currentPage + 2);

      if (start === 1) {
        end = maxVisiblePages;
      } else if (end === totalPages) {
        start = totalPages - maxVisiblePages + 1;
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
    }

    return pages.map((page) => (
      <button
        key={page}
        onClick={() => onPageChange(page)}
        className={`w-10 h-10 rounded-xl font-sans text-xs font-bold transition-all border ${
          currentPage === page
            ? 'bg-[#4680FF] border-[#4680FF] text-white shadow-lg shadow-[#4680FF]/25'
            : 'bg-white border-[#F0F0F0] text-[#8C8C8C] hover:border-[#4680FF]/30 hover:text-[#4680FF]'
        }`}
      >
        {page}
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
