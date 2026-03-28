'use client';

import { ThemedProfilePage } from '@/modules/account/ThemedProfilePage';

export default function SysAdminProfilePage() {
  return (
    <ThemedProfilePage
      theme={{
        accent: '#4680FF',
        accentBg: 'bg-blue-50',
        accentText: 'text-blue-600',
        accentBar: 'bg-[#4680FF]',
        portalName: 'QUẢN TRỊ HỆ THỐNG',
        roleLabel: 'System Admin',
      }}
    />
  );
}
