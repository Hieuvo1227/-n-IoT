'use client';

import { ThemedProfilePage } from '@/modules/account/ThemedProfilePage';

export default function SecurityProfilePage() {
  return (
    <ThemedProfilePage
      theme={{
        accent: '#059669',
        accentBg: 'bg-emerald-50',
        accentText: 'text-emerald-700',
        accentBar: 'bg-[#059669]',
        portalName: 'CỔNG AN NINH',
        roleLabel: 'Security Officer',
      }}
    />
  );
}
