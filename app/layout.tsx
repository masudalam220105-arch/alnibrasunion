import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { PortalMotionConfig } from '@/components/MotionPrimitives';

export const metadata: Metadata = {
  title: 'Al-Nibras Class Union Portal',
  description:
    'Connecting Students, Building Community, Creating Opportunities. Official Class Union Management Portal for Al-Nibras.',
  openGraph: {
    title: 'Al-Nibras Class Union Portal',
    description:
      'Connecting Students, Building Community, Creating Opportunities. Official Class Union Management Portal for Al-Nibras.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Al-Nibras Class Union Portal',
    description:
      'Connecting Students, Building Community, Creating Opportunities. Official Class Union Management Portal for Al-Nibras.',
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
          href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Cinzel:wght@600;700;800&family=Great+Vibes&family=Montserrat:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Poppins:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[#F8FAF7] dark:bg-[#071713] text-[#17221F] dark:text-[#F0F5F2] font-sans antialiased selection:bg-[#D4AF37]/25 selection:text-[#064E3B] dark:selection:text-[#D4AF37]"
      >
        <ThemeProvider>
          <PortalMotionConfig>{children}</PortalMotionConfig>
        </ThemeProvider>
      </body>
    </html>
  );
}
