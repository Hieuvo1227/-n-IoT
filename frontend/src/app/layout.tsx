import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/modules/auth/AuthContext';
import ErrorBoundary from '@/components/ErrorBoundary';

export const metadata: Metadata = {
  title: 'SAMS Dashboard',
  description: 'Smart Access Management System',
};

import { LanguageProvider } from '@/modules/i18n/LanguageContext';
import { ConfirmProvider } from '@/components/shared/ConfirmContext';
import { ToastProvider } from '@/components/shared/Toast';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900">
        <ErrorBoundary>
          <LanguageProvider>
            <AuthProvider>
              <ConfirmProvider>
                <ToastProvider>
                  {children}
                </ToastProvider>
              </ConfirmProvider>
            </AuthProvider>
          </LanguageProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
