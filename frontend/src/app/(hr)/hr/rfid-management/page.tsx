'use client';

import React, { useState, useEffect } from 'react';
import { CreditCard, Plus, ShieldOff, RefreshCw, CheckCircle2, AlertTriangle, Search, Loader2 } from 'lucide-react';
import { Card } from '@/components/shared/Card';
import { PageHeader } from '@/components/shared/PageHeader';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/shared/Button';
import { useTranslation } from '@/modules/i18n/LanguageContext';
import apiClient from '@/lib/api-client';
import { useToast } from '@/components/shared/Toast';
import { Pagination } from '@/components/shared/Pagination';

interface CredentialRecord {
  id: string;
  cred_type: string;
  cred_value: string;
  is_active: boolean;
}

interface UserRecord {
  id: string;
  full_name: string;
  employee_code: string;
  email: string;
  rfid_uid?: string | null;
  credential?: CredentialRecord | null;
}

export default function RfidManagementPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  // Assign modal state
  const [assignModal, setAssignModal] = useState<{ open: boolean; user: UserRecord | null }>({ open: false, user: null });
  const [rfidInput, setRfidInput] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Credentials viewer state
  const [credsModal, setCredsModal] = useState<{ open: boolean; user: UserRecord | null; creds: CredentialRecord[] }>({ open: false, user: null, creds: [] });
  const [loadingCreds, setLoadingCreds] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/users?limit=100');
      setUsers(res.data?.data || res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const openCredsModal = async (user: UserRecord) => {
    setCredsModal({ open: true, user, creds: [] });
    try {
      setLoadingCreds(true);
      const res = await apiClient.get(`/users/${user.id}/credentials`);
      setCredsModal(prev => ({ ...prev, creds: res.data || [] }));
    } catch (e) { console.error(e); }
    finally { setLoadingCreds(false); }
  };

  const handleAssignRfid = async () => {
    if (!assignModal.user || !rfidInput.trim()) return;
    try {
      setAssigning(true);
      await apiClient.put(`/users/${assignModal.user.id}/rfid`, { rfid_uid: rfidInput.trim() });
      setAssignModal({ open: false, user: null });
      setRfidInput('');
      toast({
        title: t('success_init'),
        message: `${t('confirm_assign')} ${t('success')} ${assignModal.user.full_name}.`,
        variant: 'success'
      });
      fetchUsers();
    } catch (e: any) {
      toast({
        title: t('exec_error'),
        message: e?.response?.data?.message || t('error'),
        variant: 'error'
      });
    } finally {
      setAssigning(false);
    }
  };

  const handleRevoke = async (credId: string) => {
    try {
      setRevoking(credId);
      await apiClient.delete(`/users/credentials/${credId}`);
      setCredsModal(prev => ({
        ...prev,
        creds: prev.creds.map(c => c.id === credId ? { ...c, is_active: false } : c),
      }));
    } catch (e) { console.error(e); }
    finally { setRevoking(null); }
  };

  const filtered = users.filter(u =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.employee_code?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const currentData = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('rfid_management_title')}
        description={t('rfid_management_desc')}
        portalName={t('hr_portal_name' as any)}
      >
        <button onClick={fetchUsers} className="h-12 px-6 border border-[#F0F0F0] font-bold font-display uppercase text-[10px] tracking-widest text-[#8C8C8C] hover:text-[#262626] transition-all flex items-center">
          <RefreshCw size={14} className="mr-2" /> {t('refresh')}
        </button>
      </PageHeader>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#BFBFBF]" />
        <input
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          placeholder={t('rfid_search_placeholder')}
          className="w-full pl-12 pr-4 py-4 bg-white border border-[#F0F0F0] text-sm font-bold text-[#262626] focus:ring-2 focus:ring-[#4680FF]/20 outline-none transition-all"
        />
      </div>

      {/* Table */}
      <Card className="p-0 border-none shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#F8F9FA] border-b border-[#F0F0F0]">
              <tr>
                <th className="px-8 py-5 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">{t('personnel_header')}</th>
                <th className="px-8 py-5 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">{t('employee_code_short')}</th>
                <th className="px-8 py-5 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest">{t('card_status')}</th>
                <th className="px-8 py-5 text-[10px] font-bold text-[#BFBFBF] uppercase tracking-widest text-right">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F9FA]">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={4} className="px-8 py-8"><div className="h-4 bg-gray-50 rounded-lg w-full" /></td>
                  </tr>
                ))
              ) : currentData.length === 0 ? (
                <tr><td colSpan={4} className="px-8 py-16 text-center text-[#BFBFBF] text-sm">{t('no_attendance_records')}</td></tr>
              ) : currentData.map(user => (
                <tr key={user.id} className="hover:bg-[#F8F9FA] transition-colors group">
                  <td className="px-8 py-5">
                    <div>
                      <p className="text-sm font-bold text-[#262626]">{user.full_name}</p>
                      <p className="text-[11px] text-[#8C8C8C]">{user.email}</p>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className="text-[11px] font-bold text-[#8C8C8C] uppercase tracking-widest">{user.employee_code || '—'}</span>
                  </td>
                  <td className="px-8 py-5">
                    {user.rfid_uid ? (
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold uppercase tracking-widest border border-emerald-100">
                        <CheckCircle2 size={10} className="inline mr-1" />{t('assigned')}
                      </span>
                    ) : (
                      <span className="px-3 py-1 bg-red-50 text-red-500 text-[10px] font-bold uppercase tracking-widest border border-red-100">
                        <AlertTriangle size={10} className="inline mr-1" />{t('no_card')}
                      </span>
                    )}
                  </td>
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => openCredsModal(user)}
                        className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest border border-[#F0F0F0] hover:border-[#4680FF] hover:text-[#4680FF] text-[#8C8C8C] transition-all"
                      >
                        <CreditCard size={12} className="inline mr-1" />{t('view_card')}
                      </button>
                      <button
                        onClick={() => setAssignModal({ open: true, user })}
                        className="px-4 py-2 text-[10px] font-bold font-display uppercase tracking-widest bg-[#4680FF] text-white hover:bg-[#004AEB] transition-all shadow-sm"
                      >
                        <Plus size={12} className="inline mr-1" />{t('assign_card')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && totalPages > 1 && (
          <div className="px-8 py-6 bg-[#F8F9FA] border-t border-[#F0F0F0]">
            <Pagination 
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={filtered.length}
              itemsPerPage={ITEMS_PER_PAGE}
            />
          </div>
        )}
      </Card>

      {/* Assign RFID Modal */}
      <Modal isOpen={assignModal.open} onClose={() => setAssignModal({ open: false, user: null })} title={t('assign_new_rfid')}>
        <div className="p-6 space-y-6">
          <div className="p-4 bg-amber-50 border border-amber-100 text-[11px] font-bold text-amber-700 uppercase tracking-widest">
            ⚠ {t('old_rfid_warning')}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-bold text-[#262626]">{t('personnel_header')}: <span className="text-[#4680FF]">{assignModal.user?.full_name}</span></p>
            <label className="text-[10px] font-bold text-[#8C8C8C] uppercase tracking-widest">{t('new_rfid_uid')}</label>
            <input
              value={rfidInput}
              onChange={e => setRfidInput(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, ''))}
              placeholder={t('rfid_uid_placeholder' as any)}
              className="w-full p-4 bg-[#F8F9FA] border-none text-sm font-bold text-[#262626] focus:ring-2 focus:ring-[#4680FF]/20 outline-none"
            />
            <p className="text-[10px] text-[#BFBFBF]">{t('rfid_scan_msg')}</p>
          </div>
          <div className="flex space-x-3">
            <button onClick={() => setAssignModal({ open: false, user: null })} className="flex-1 h-12 border border-[#F0F0F0] text-[10px] font-bold uppercase tracking-widest text-[#8C8C8C] hover:text-[#262626]">{t('cancel')}</button>
            <button onClick={handleAssignRfid} disabled={assigning || !rfidInput.trim()} className="flex-1 h-12 bg-[#4680FF] text-white text-[10px] font-bold uppercase tracking-widest hover:bg-[#004AEB] disabled:opacity-60 flex items-center justify-center">
              {assigning ? <Loader2 size={14} className="animate-spin mr-2" /> : null}
              {assigning ? t('processing') : t('confirm_assign')}
            </button>
          </div>
        </div>
      </Modal>

      {/* View Credentials Modal */}
      <Modal isOpen={credsModal.open} onClose={() => setCredsModal({ open: false, user: null, creds: [] })} title={`${t('cards_of')} ${credsModal.user?.full_name}`}>
        <div className="p-6 space-y-4">
          {loadingCreds ? (
            <div className="py-12 text-center"><Loader2 size={24} className="animate-spin mx-auto text-[#4680FF]" /></div>
          ) : credsModal.creds.length === 0 ? (
            <p className="text-center text-[#8C8C8C] text-sm py-8">{t('no_credentials_found')}</p>
          ) : (
            <div className="divide-y divide-[#F8F9FA]">
              {credsModal.creds.map(cred => (
                <div key={cred.id} className="flex items-center justify-between py-4">
                  <div>
                    <span className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest mr-2 ${cred.cred_type === 'RFID' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>{cred.cred_type}</span>
                    <span className="font-mono text-sm text-[#262626]">{cred.cred_value}</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className={`px-2 py-1 text-[9px] font-bold uppercase ${cred.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                      {cred.is_active ? t('active' as any) : t('revoked' as any)}
                    </span>
                    {cred.is_active && (
                      <button
                        onClick={() => handleRevoke(cred.id)}
                        disabled={revoking === cred.id}
                        className="px-3 py-1.5 bg-red-50 text-red-500 text-[9px] font-bold uppercase tracking-widest hover:bg-red-100 transition-all disabled:opacity-50"
                      >
                        {revoking === cred.id ? <Loader2 size={10} className="animate-spin inline" /> : <ShieldOff size={10} className="inline mr-1" />}
                        {t('revoke')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
