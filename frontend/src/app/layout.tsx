import type { Metadata } from 'next';
import '@fontsource/inter';
import './globals.css';
import { AuthProvider } from '@/modules/auth/AuthContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import { LanguageProvider } from '@/modules/i18n/LanguageContext';
import { ConfirmProvider } from '@/components/shared/ConfirmContext';
import { ToastProvider } from '@/components/shared/Toast';
import { SWRConfig } from 'swr';
import { CommandPaletteRoot } from '@/components/shared/CommandPaletteRoot';
import SWRegistration from '@/components/shared/SWRegistration';


export const metadata: Metadata = {
  title: 'SAMS V3.0 - Hệ thống Quản lý Truy cập Thông minh',
  description: 'Giải pháp quản lý an ninh và nhân sự tập trung cho tòa nhà hiện đại.',
  icons: {
    icon: '/pictures/logo1.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#4680FF" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body className="bg-gray-50 text-gray-900">
        <ErrorBoundary>
          <LanguageProvider>
            <AuthProvider>
              <ConfirmProvider>
                <ToastProvider>
                  <SWRConfig value={{ 
                    dedupingInterval: 2000, 
                    focusThrottleInterval: 5000,
                    revalidateOnFocus: true 
                  }}>
                    <CommandPaletteRoot />
                    {children}
                  </SWRConfig>
                </ToastProvider>
              </ConfirmProvider>
            </AuthProvider>
          </LanguageProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
