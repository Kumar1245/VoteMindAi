import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
import { ReactQueryProvider } from '@/providers/ReactQueryProvider';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'VoteMind AI',
    template: '%s | VoteMind AI',
  },
  description: 'Political intelligence and campaign operations, in one command center.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  return (
    <html lang="en">
      <head>
        {googleMapsApiKey ? (
          <Script
            src={`https://maps.googleapis.com/maps/api/js?key=${googleMapsApiKey}&libraries=places&loading=async`}
            strategy="afterInteractive"
          />
        ) : null}
      </head>
      <body suppressHydrationWarning>
        <ReactQueryProvider>{children}</ReactQueryProvider>
      </body>
    </html>
  );
}
