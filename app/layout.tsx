import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { PortalMotionConfig } from '@/components/MotionPrimitives';

export const metadata: Metadata = {
  title: 'Al-Nibras Educational Portal · DHBC – 11th Batch',
  description:
    'Enlightening Minds, Empowering the Future. Official Islamic Educational & Class Union Portal for Al-Nibras (DHBC – 11th Batch).',
  icons: {
    icon: [
      { url: '/favicon-logo.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: ['/favicon-logo.png'],
    apple: [{ url: '/favicon-logo.png', sizes: '512x512', type: 'image/png' }],
  },
  openGraph: {
    title: 'Al-Nibras Educational Portal · DHBC – 11th Batch',
    description:
      'Enlightening Minds, Empowering the Future. Official Educational Web Portal for DHBC – 11th Batch.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Al-Nibras Educational Portal · DHBC – 11th Batch',
    description:
      'Enlightening Minds, Empowering the Future. Official Educational Web Portal for DHBC – 11th Batch.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/favicon-logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=JetBrains+Mono:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-white dark:bg-[#061325] text-[#0A2240] dark:text-[#F8FAFC] font-sans antialiased selection:bg-[#0D9488]/20 selection:text-[#0A2240] dark:selection:bg-[#F58B00]/25 dark:selection:text-white"
      >
        <ThemeProvider>
          <PortalMotionConfig>{children}</PortalMotionConfig>
        </ThemeProvider>
      </body>
    </html>
  );
}
