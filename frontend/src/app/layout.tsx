import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { LanguageProvider } from '@/providers/LanguageProvider';
import { TelegramProvider } from '@/providers/TelegramProvider';
import '@/styles/globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Yaqub Pizza',
  description: "Yaqub Pizza — issiq va mazali pitsa 35 daqiqada BEPUL yetkazib beriladi. Telegram Mini App.",
  icons: { icon: '/images/logo.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#1E0707',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" className={jakarta.variable}>
      <body className="font-sans">
        {/* Rasmiy Telegram WebApp skripti — window.Telegram.WebApp */}
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        <TelegramProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </TelegramProvider>
      </body>
    </html>
  );
}
