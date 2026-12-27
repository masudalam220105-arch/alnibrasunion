import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { PortalMotionConfig } from '@/components/MotionPrimitives';

export const metadata: Metadata = {
  title: 'Al-Nibras Class Union Portal',
  description:
    'Connecting Students, Building Community, Creating Opportunities. Official Digital Class Union Service Portal for Al-Nibras.',
  openGraph: {
    title: 'Al-Nibras Class Union Portal',
    description:
      'Connecting Students, Building Community, Creating Opportunities. Official Digital Class Union Service Portal for Al-Nibras.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Al-Nibras Class Union Portal',
    description:
      'Connecting Students, Building Community, Creating Opportunities. Official Digital Class Union Service Portal for Al-Nibras.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[#FFF7ED] dark:bg-[#14090E] text-[#1E293B] dark:text-[#FFF7ED] font-sans antialiased selection:bg-[#9F1239]/20 selection:text-[#581C2D] dark:selection:bg-[#D4A72C]/25 dark:selection:text-white"
      >
        <ThemeProvider>
          <PortalMotionConfig>{children}</PortalMotionConfig>
        </ThemeProvider>
      </body>
    </html>
  );
}
