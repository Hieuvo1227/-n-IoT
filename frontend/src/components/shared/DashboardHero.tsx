'use client';

import React from 'react';
import { useAuth } from '@/modules/auth/AuthContext';
import { ArrowRight, BadgeCheck, Sparkles } from 'lucide-react';

interface DashboardHeroProps {
  title: string;
  description: string;
}

export const DashboardHero: React.FC<DashboardHeroProps> = ({ title, description }) => {
  const { user } = useAuth();
  
  return (
    <div className="relative overflow-hidden rounded-none bg-white border border-[#F0F0F0] p-10 lg:p-14 shadow-sm group">
      {/* Subtle Blue Gradient Accent */}
      <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-[#4680FF]/5 to-transparent pointer-events-none" />
      
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
        <div className="max-w-2xl space-y-6">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-[#F0F4FF] text-[#4680FF] rounded-none">
             <BadgeCheck size={12} />
             <span className="text-[9px] font-bold font-sans uppercase tracking-widest leading-none">Verified System Operator</span>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-4xl lg:text-5xl font-bold font-sans text-[#262626] tracking-tight leading-tight">
              {title}
            </h1>
            <p className="text-[#8C8C8C] text-sm lg:text-base font-medium leading-relaxed max-w-xl">
              {description}
            </p>
          </div>


        </div>

        <div className="hidden lg:block">
           <div className="w-56 h-56 relative">
              <div className="absolute inset-0 bg-[#F0F4FF] rounded-none animate-pulse opacity-40" />
              <div className="absolute inset-8 border border-[#4680FF]/10 rounded-none border-dashed animate-spin duration-[15s]" />
              <div className="absolute inset-0 flex items-center justify-center">
                 <div className="w-28 h-28 bg-white rounded-none shadow-sm flex items-center justify-center border border-[#F0F0F0]">
                    <Sparkles className="text-[#4680FF] w-10 h-10" />
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};
