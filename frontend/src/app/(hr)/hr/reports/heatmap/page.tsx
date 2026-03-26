"use client";

import React, { useMemo } from 'react';
import useSWR from 'swr';
import { 
  Activity, 
  ShieldAlert, 
  Map as MapIcon, 
  Clock, 
  Info,
  Loader2,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';

const fetcher = (url: string) => apiClient.get(url).then(res => res.data);

export default function AnomalyHeatmapPage() {
  const { t } = useTranslation();
  const { data: heatmapData, isLoading } = useSWR('/access-logs/heatmap', fetcher);
  const { data: zones } = useSWR('/zones', fetcher);

  const hours = Array.from({ length: 24 }, (_, i) => i);
  
  const matrix = useMemo(() => {
    if (!heatmapData || !zones) return [];
    
    // Zones might be paginated { data, total, ... } or a flat array
    const zoneArray = Array.isArray(zones) ? zones : (zones.data || []);
    
    return zoneArray.map((zone: any) => {
      const zoneRows = hours.map(hour => {
        const found = heatmapData.find((d: any) => d.zone_id === zone.id && d.hour === hour);
        return {
          hour,
          count: found?.count || 0,
          risk: found?.risk || 0,
          denied: found?.deniedCount || 0
        };
      });
      return { zone, data: zoneRows };
    });
  }, [heatmapData, zones]);

  const getHeatColor = (count: number, risk: number) => {
    if (risk > 10) return 'bg-red-500 hover:bg-red-600'; // High risk (denials)
    if (count > 50) return 'bg-blue-600 hover:bg-blue-700'; // High volume
    if (count > 20) return 'bg-blue-400 hover:bg-blue-500';
    if (count > 5) return 'bg-blue-200 hover:bg-blue-300';
    if (count > 0) return 'bg-blue-50 hover:bg-blue-100';
    return 'bg-gray-50';
  };

  return (
    <div className="space-y-6">
      <PageHeader 
        title={t('anomaly_heatmap_title')}
        description={t('anomaly_heatmap_desc')}
        portalName={t('security_hr_portal' as any)}
      />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
         {/* Sidebar Stats */}
         <div className="space-y-6">
            <Card className="p-6 border-none shadow-sm bg-gradient-to-br from-[#4680FF] to-[#004AEB] text-white">
               <div className="space-y-4">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                     <Zap size={20} />
                  </div>
                  <div>
                     <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">{t('system_sensitivity')}</p>
                     <p className="text-2xl font-black">{t('high_active')}</p>
                  </div>
                  <p className="text-[10px] leading-relaxed opacity-70">
                     {t('system_scanning_msg')}
                  </p>
               </div>
            </Card>

            <Card className="p-5 border-none shadow-sm space-y-4">
               <h4 className="text-[10px] font-black uppercase tracking-widest text-[#8C8C8C] flex items-center space-x-2">
                  <ShieldAlert size={14} className="text-red-500" />
                  <span>{t('legend')}</span>
               </h4>
               <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                     <div className="w-4 h-4 bg-red-500 rounded-sm" />
                     <span className="text-[11px] font-bold text-[#595959]">{t('high_risk_denials')}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                     <div className="w-4 h-4 bg-blue-600 rounded-sm" />
                     <span className="text-[11px] font-bold text-[#595959]">{t('high_volume_access')}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                     <div className="w-4 h-4 bg-blue-200 rounded-sm" />
                     <span className="text-[11px] font-bold text-[#595959]">{t('low_activity')}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                     <div className="w-4 h-4 bg-gray-50 border border-gray-100 rounded-sm" />
                     <span className="text-[11px] font-bold text-[#595959]">{t('no_activity')}</span>
                  </div>
               </div>
            </Card>
         </div>

         {/* Main Heatmap Area */}
         <Card className="xl:col-span-3 p-8 border-none shadow-sm overflow-hidden">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center space-x-2">
                  <Activity size={18} className="text-[#4680FF]" />
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#262626]">{t('density_map')}</h3>
               </div>
               <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                     <Clock size={14} className="text-[#BFBFBF]" />
                     <span className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('timezone')}</span>
                  </div>
               </div>
            </div>

            {isLoading ? (
               <div className="h-[400px] flex items-center justify-center">
                  <Loader2 className="animate-spin text-[#4680FF]" size={32} />
               </div>
            ) : (
               <div className="space-y-2 overflow-x-auto pb-4 custom-scrollbar">
                  {/* Hour Markers */}
                  <div className="flex">
                     <div className="w-32 shrink-0" /> {/* Zone label spacer */}
                     <div className="flex flex-1 justify-between px-2">
                        {hours.map(h => (
                           <div key={h} className="w-6 text-center text-[9px] font-bold text-[#BFBFBF]">{h}h</div>
                        ))}
                     </div>
                  </div>

                  {matrix.map((row: any) => (
                     <div key={row.zone.id} className="flex items-center group">
                        <div className="w-32 shrink-0 pr-4">
                           <p className="text-[11px] font-bold text-[#262626] font-sans truncate group-hover:text-[#4680FF] transition-colors">{row.zone.name}</p>
                        </div>
                        <div className="flex flex-1 justify-between px-2 items-center bg-[#F8F9FA]/50 group-hover:bg-[#F0F4FF] py-1 rounded-md transition-all">
                           {row.data.map((cell: any, idx: number) => (
                              <div 
                                 key={idx}
                                 className={`w-6 h-6 rounded-sm transition-all cursor-pointer relative group/cell ${getHeatColor(cell.count, cell.risk)}`}
                                 title={`${row.zone.name} @ ${cell.hour}h: ${cell.count} ${t('logs').toLowerCase()}, ${cell.denied} ${t('denied').toLowerCase()}`}
                              >
                                 {(cell.risk > 10) && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                       <AlertTriangle size={10} className="text-white animate-pulse" />
                                    </div>
                                 )}
                                 <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/cell:block z-20">
                                    <div className="bg-[#262626] text-white text-[9px] font-bold px-3 py-2 rounded-lg whitespace-nowrap shadow-xl">
                                       <div className="border-b border-white/10 pb-1 mb-1">{cell.hour}:00 - {cell.hour}:59</div>
                                       <div>{t('logs')}: {cell.count}</div>
                                       <div className="text-red-400">{t('denied')}: {cell.denied}</div>
                                    </div>
                                    <div className="w-2 h-2 bg-[#262626] rotate-45 mx-auto -mt-1" />
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>
                  ))}
               </div>
            )}

            {/* Legend/Footer Info */}
            <div className="mt-8 pt-6 border-t border-[#F8F9FA] flex items-start space-x-3">
               <Info size={16} className="text-[#BFBFBF] shrink-0 mt-0.5" />
               <p className="text-[10px] text-[#8C8C8C] leading-relaxed uppercase tracking-tight font-bold">
                  {t('heatmap_footer_msg')}
               </p>
            </div>
         </Card>
      </div>
    </div>
  );
}
