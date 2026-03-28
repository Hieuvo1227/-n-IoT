"use client";

import { ThemedProfilePage } from '@/modules/account/ThemedProfilePage';

export default function UserProfilePage() {
  return (
    <ThemedProfilePage 
      theme={{
        accent: '#D97706', 
        accentBg: 'bg-amber-50',
        accentText: 'text-amber-600',
        accentBar: 'bg-amber-500',
        portalName: 'CỔNG THÀNH VIÊN',
        roleLabel: 'User'
      }}
    />
  );
}
