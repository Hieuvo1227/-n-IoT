import GuardSidebar from '@/components/GuardSidebar';
import Header from '@/components/Header';

export default function GuardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 text-gray-900">
      <GuardSidebar />
      <div className="flex flex-col flex-1 w-full relative">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
