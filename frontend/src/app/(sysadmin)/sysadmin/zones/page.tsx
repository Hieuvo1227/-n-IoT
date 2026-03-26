'use client';

import React, { useEffect, useState } from 'react';
import { Layers, Plus, Edit2, Trash2, ShieldCheck, AlertCircle, Search, X } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { Button } from '@/components/shared/Button';
import { Card } from '@/components/shared/Card';
import { Modal } from '@/components/shared/Modal';
import { FormField, Input, Select } from '@/components/shared/FormPrimitives';
import { useConfirm } from '@/components/shared/ConfirmContext';
import { useToast } from '@/components/shared/Toast';
import { Skeleton } from '@/components/shared/Skeleton';
import { PageHeader } from '@/components/shared/PageHeader';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import { useDebounce } from '@/hooks';

interface Zone {
  id: string;
  zone_name: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
}

export default function ZoneConfigurationPage() {
  const { confirm } = useConfirm();
  const { toast } = useToast();
  const { t } = useTranslation();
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
      params.append('limit', '10');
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
      toast({
        title: t('error' as any),
        message: t('error' as any),
        variant: 'error'
      });
    }
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'HIGH': return 'text-red-600 bg-red-50 border-red-100';
      case 'MEDIUM': return 'text-amber-600 bg-amber-50 border-amber-100';
      default: return 'text-emerald-600 bg-emerald-50 border-emerald-100';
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          Array(4).fill(0).map((_, i) => (
            <Card key={i} className="p-6 border-slate-100 flex flex-col justify-between h-[200px]">
               <div className="space-y-4">
                  <Skeleton className="w-12 h-12 rounded-xl" />
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-20" />
               </div>
               <Skeleton className="h-4 w-24" />
            </Card>
          ))
        ) : filteredZones.length === 0 ? (
          <div className="col-span-full py-20 bg-white border border-dashed border-[#F0F0F0] rounded-[2rem] flex flex-col items-center justify-center space-y-4">
             <div className="w-16 h-16 bg-[#F8F9FA] rounded-2xl flex items-center justify-center text-[#BFBFBF]">
                <Layers size={32} />
             </div>
             <p className="text-sm font-bold text-[#8C8C8C] uppercase tracking-widest text-center">{t('no_zones_found')}</p>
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
            <Card key={zone.id} className="p-6 border-slate-100 hover:ring-2 hover:ring-blue-500/20 transition-all flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-slate-50 rounded-xl text-slate-400">
                    <Layers size={20} />
                  </div>
                  <div className="flex space-x-1">
                    <button onClick={() => handleOpenModal(zone)} className="p-1.5 text-slate-300 hover:text-blue-600"><Edit2 size={14} /></button>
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
                          }
                        }
                      }}
                      className="p-1.5 text-slate-300 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <h3 className="font-extrabold text-slate-800 tracking-tight text-lg mb-1">{zone.zone_name}</h3>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-sans uppercase border ${getRiskColor(zone.risk_level)}`}>
                  {zone.risk_level === 'HIGH' ? t('risk_high_label') : zone.risk_level === 'MEDIUM' ? t('risk_medium_label') : t('risk_low_label')}
                </span>
              </div>
              
              <div className="mt-6 flex items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <ShieldCheck size={12} className="mr-1.5 text-blue-500" />
                {t('protection_active')}
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Pagination Controls */}
      {!loading && totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between bg-white p-4 border border-[#F0F0F0] rounded-none">
          <div className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">
            {t('displaying_label')} {zones.length} / {totalItems} {t('zones_unit')}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              variant="secondary"
              className="h-8 px-3 text-[10px] font-bold border-[#F0F0F0] rounded-none hover:bg-[#F8F9FA]"
            >
              {t('prev')}
            </Button>
            
            <div className="flex items-center space-x-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setCurrentPage(p)}
                  className={`w-8 h-8 text-[10px] font-bold transition-all ${
                    currentPage === p 
                      ? 'bg-[#262626] text-white shadow-md' 
                      : 'text-[#8C8C8C] hover:bg-[#F8F9FA] hover:text-[#262626]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <Button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              variant="secondary"
              className="h-8 px-3 text-[10px] font-bold border-[#F0F0F0] rounded-none hover:bg-[#F8F9FA]"
            >
              {t('next')}
            </Button>
          </div>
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
