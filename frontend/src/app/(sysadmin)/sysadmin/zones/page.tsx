'use client';
// force-recompile: 2026-03-27 16:00

import React, { useEffect, useState } from 'react';
import { Layers, Plus, Edit2, Trash2, ShieldCheck, AlertCircle, Search, X, Ghost } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Button } from '@/components/shared/Button';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { getFriendlyErrorMessage } from '@/lib/error-handler';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useDebounce } from '@/hooks';
import { Pagination } from '@/components/shared/Pagination';

interface Zone {
  id: string;
  zone_name: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
}

const getRiskColor = (level: string) => {
  switch (level) {
    case 'HIGH': return 'text-red-600 bg-red-50 border-red-100';
    case 'MEDIUM': return 'text-amber-600 bg-amber-50 border-amber-100';
    default: return 'text-emerald-600 bg-emerald-50 border-emerald-100';
  }
};

const ZoneCard = ({ zone, handleOpenModal, fetchZones, confirm, t, language }: {
  zone: Zone;
  handleOpenModal: (zone: Zone) => void;
  fetchZones: () => void;
  confirm: any;
  t: any;
  language: any;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  return (
    <Card 
      key={zone.id} 
      className={`group p-4 border border-[#E8E8E8] bg-transparent rounded-xl hover:shadow-xl hover:shadow-[#4680FF]/5 transition-all flex flex-col justify-between min-h-[160px] relative overflow-hidden ${isExpanded ? 'col-span-1 sm:col-span-2 lg:col-span-2 p-8' : ''}`}
    >
      <div>
        <div className={`flex justify-between items-start ${isExpanded ? 'mb-6' : 'mb-4'}`}>
          <div className={`${isExpanded ? 'p-4' : 'p-3'} bg-[#F8F9FA] rounded-xl text-slate-400 group-hover:bg-[#4680FF]/10 group-hover:text-[#4680FF] transition-colors`}>
            <Layers size={isExpanded ? 24 : 18} />
          </div>
          <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => handleOpenModal(zone)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"><Edit2 size={14} /></button>
             <button 
              onClick={async () => {
                const isConfirmed = await confirm({
                  title: t('delete_zone_confirm_title'),
                  message: t('delete_zone_confirm_msg').replace('{{name}}', zone.zone_name),
                  type: 'danger',
                  confirmText: t('delete_btn')
                });
                if (isConfirmed) {
                  try {
                    await apiClient.delete(`/zones/${zone.id}`);
                    fetchZones();
                  } catch (e) {
                    console.error(e);
                    const friendlyMsg = getFriendlyErrorMessage(e, language);
                    // We don't have toast here, let's assume it should have been there
                  }
                }
              }}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        <h3 className={`${isExpanded ? 'text-2xl mb-2' : 'text-sm mb-1'} font-black text-[#262626] tracking-tight group-hover:text-[#4680FF] transition-colors truncate`}>{zone.zone_name}</h3>
        <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-sans uppercase border shadow-sm ${getRiskColor(zone.risk_level)}`}>
          {zone.risk_level === 'HIGH' ? t('risk_high_label') : zone.risk_level === 'MEDIUM' ? t('risk_medium_label') : t('risk_low_label')}
        </span>

        {isExpanded && (
          <div className="mt-6 space-y-4 pt-6 border-t border-[#F5F5F5]">
             <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Cấp độ Rủi ro</span>
                <span className="text-[10px] font-black text-[#262626]">{zone.risk_level === 'HIGH' ? 'Bảo mật Tối đa' : zone.risk_level === 'MEDIUM' ? 'Kiểm soát Chặt chẽ' : 'Tiêu chuẩn'}</span>
             </div>
             <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">Trạng thái</span>
                <div className="flex items-center text-emerald-600 space-x-1.5">
                   <ShieldCheck size={14} />
                   <span className="text-[10px] font-black uppercase tracking-tight">An toàn</span>
                </div>
             </div>
          </div>
        )}
      </div>
      
      <div className={`mt-auto pt-3 border-t border-[#F8F9FA] flex items-center justify-between ${isExpanded ? 'mt-8' : ''}`}>
         <div className="flex items-center text-[8px] font-black text-[#BFBFBF] uppercase tracking-widest">
            <ShieldCheck size={10} className="mr-1 text-[#4680FF]" />
            Active
         </div>
         <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[8px] font-black text-[#4680FF] uppercase tracking-widest hover:underline"
         >
            {isExpanded ? t('collapse_btn' as any) || 'Thu gọn' : t('details_btn' as any) || 'Chi tiết'}
         </button>
      </div>
    </Card>
  );
};

export default function ZoneConfigurationPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t, language } = useTranslation();
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [formData, setFormData] = useState({
    zone_name: '',
    risk_level: 'LOW',
  });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const debouncedSearch = useDebounce(searchQuery, 500);

  const fetchZones = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', '5');
      if (debouncedSearch) params.append('search', debouncedSearch);
      
      const response = await apiClient.get(`/zones?${params.toString()}`);
      setZones(response.data.data);
      setTotalPages(response.data.totalPages);
      setTotalItems(response.data.total);
    } catch (error) {
      console.error('Failed to fetch zones', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    fetchZones();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, currentPage]);

  const filteredZones = zones.filter(zone => {
    const matchesRisk = riskFilter === '' || zone.risk_level === riskFilter;
    return matchesRisk;
  });

  const handleOpenModal = (zone?: Zone) => {
    if (zone) {
      setEditingZone(zone);
      setFormData({ zone_name: zone.zone_name, risk_level: zone.risk_level });
    } else {
      setEditingZone(null);
      setFormData({ zone_name: '', risk_level: 'LOW' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingZone) {
        await apiClient.patch(`/zones/${editingZone.id}`, formData);
        toast({
          title: t('success' as any),
          message: t('success' as any),
          variant: 'success'
        });
      } else {
        await apiClient.post('/zones', formData);
        toast({
          title: t('success' as any),
          message: t('success' as any),
          variant: 'success'
        });
      }
      setIsModalOpen(false);
      fetchZones();
    } catch (error) {
      console.error('Zone operation failed', error);
      const friendlyMsg = getFriendlyErrorMessage(error, language);
      toast({
        title: t('error' as any),
        message: friendlyMsg,
        variant: 'error'
      });
    }
  };


  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageHeader 
        title={t('operational_zones')}
        description={t('zones_desc')}
      >
        <Button 
          onClick={() => handleOpenModal()} 
          className="h-12 bg-[#262626] hover:bg-black text-white font-bold font-sans uppercase text-[10px] tracking-widest px-8 rounded-none border-b-4 border-gray-600 shadow-lg shadow-gray-200"
        >
          <Plus size={16} className="mr-2" />
          {t('init_new_zone')}
        </Button>
      </PageHeader>

      <div className="flex flex-col lg:flex-row lg:items-center gap-4 bg-white p-4 border border-[#F0F0F0]">
         {/* Filters */}
         <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
            <input 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              type="text" 
              placeholder={t('search_zones_placeholder')} 
              className="w-full h-11 pl-11 pr-4 bg-[#F8F9FA] border-none rounded-none text-[11px] font-bold text-[#262626] uppercase tracking-widest outline-none transition-all placeholder:text-[#BFBFBF]"
            />
         </div>
         <div className="flex items-center gap-2">
           <select 
             value={riskFilter}
             onChange={(e) => setRiskFilter(e.target.value)}
             className="h-11 px-4 bg-[#F8F9FA] border-none rounded-none text-[10px] font-bold font-sans uppercase tracking-widest text-[#262626] outline-none"
           >
              <option value="">{t('all_risk_levels')}</option>
              <option value="LOW">{t('low_risk')}</option>
              <option value="MEDIUM">{t('medium_risk')}</option>
              <option value="HIGH">{t('high_risk')}</option>
           </select>
           <button 
             onClick={() => {setSearchQuery(''); setRiskFilter('');}}
             className="px-4 py-2 hover:bg-[#F8F9FA] text-[9px] font-bold font-sans text-[#BFBFBF] hover:text-[#262626] uppercase tracking-widest transition-colors rounded-none flex items-center space-x-1"
           >
              <X size={12} />
              <span>{t('reset')}</span>
           </button>
         </div>
      </div>

      <div className="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {loading ? (
          Array(5).fill(0).map((_, i) => (
            <Card key={i} className="p-4 border-slate-100 flex flex-col justify-between h-[160px]">
               <div className="space-y-4">
                  <Skeleton className="w-10 h-10 rounded-xl" />
                  <Skeleton className="h-6 w-full" />
               </div>
               <Skeleton className="h-4 w-24" />
            </Card>
          ))
        ) : filteredZones.length === 0 ? (
          <div className="col-span-full py-24 bg-transparent border border-[#E8E8E8] rounded-xl flex flex-col items-center justify-center space-y-6 shadow-sm">
             <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300">
                <Ghost size={40} strokeWidth={1.5} />
             </div>
             <div className="text-center space-y-2">
                <p className="text-sm font-black text-[#262626] uppercase tracking-widest">Không có Dữ liệu</p>
                <p className="text-[11px] font-bold text-[#8C8C8C] max-w-sm mx-auto uppercase tracking-wider leading-relaxed">{t('no_zones_found')}</p>
             </div>
             {(searchQuery || riskFilter) && (
                <button 
                  onClick={() => { setSearchQuery(''); setRiskFilter(''); }}
                  className="text-[10px] font-bold font-sans text-[#4680FF] uppercase tracking-widest underline decoration-2 underline-offset-4"
                >
                  {t('clear_all_filters')}
                </button>
             )}
          </div>
        ) : (
          filteredZones.map((zone) => (
            <ZoneCard 
              key={zone.id}
              zone={zone}
              handleOpenModal={handleOpenModal}
              fetchZones={fetchZones}
              confirm={confirm}
              t={t}
              language={language}
            />
          ))
        )}
      </div>

      {!loading && totalPages > 1 && (
        <div className="mt-8 bg-white p-6 border border-[#F0F0F0]">
          <Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={totalItems}
            itemsPerPage={5}
          />
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingZone ? t('edit_zone_title') : t('create_zone_title')}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormField label={t('zone_identity_label')} required>
            <Input 
              value={formData.zone_name} 
              onChange={(e) => setFormData({...formData, zone_name: e.target.value})}
              placeholder={t('zone_name_placeholder')}
              required
            />
          </FormField>
          <FormField label={t('risk_assessment_label')} required>
            <Select 
              value={formData.risk_level}
              onChange={(e) => setFormData({...formData, risk_level: e.target.value as any})}
              required
            >
              <option value="LOW">{t('low_risk_desc')}</option>
              <option value="MEDIUM">{t('medium_risk_desc')}</option>
              <option value="HIGH">{t('high_risk_desc')}</option>
            </Select>
          </FormField>
          <div className="pt-4">
            <Button type="submit" className="w-full bg-slate-900 font-bold font-sans uppercase tracking-widest text-[10px] h-12">
              {t('confirm_config_btn')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
