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
  return (
    <html lang="en">
      <head>
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=AIzaSyDXA4onyovjr7JlIra6B8b3G75A5V2K8r0&libraries=places&loading=async`}
          strategy="afterInteractive"
        />
      </head>
      <body suppressHydrationWarning>
        <ReactQueryProvider>{children}</ReactQueryProvider>
      </body>
    </html>
  );
}
