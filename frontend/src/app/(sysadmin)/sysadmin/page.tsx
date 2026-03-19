'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SysAdminPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/sysadmin/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
       <div className="animate-pulse flex flex-col items-center space-y-4">
          <div className="h-1 w-20 bg-[#4680FF] rounded-full" />
          <p className="text-[10px] font-bold font-sans uppercase tracking-[0.4em] text-[#8C8C8C]">Redirecting to Dashboard</p>
       </div>
    </div>
  );
}
