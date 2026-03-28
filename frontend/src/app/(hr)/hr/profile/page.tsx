'use client';

import { ThemedProfilePage } from '@/modules/account/ThemedProfilePage';

export default function HRProfilePage() {
  return (
    <ThemedProfilePage
      theme={{
        accent: '#6366F1',
        accentBg: 'bg-indigo-50',
        accentText: 'text-indigo-600',
        accentBar: 'bg-[#6366F1]',
        portalName: 'CỔNG NHÂN SỰ',
        roleLabel: 'HR Manager',
      }}
    />
  );
}
