import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'CodeClash.ai — Battle Arena',
  description: 'Real-time 1v1 competitive coding. Cyberpunk-grade e-sports for developers.',
  keywords: ['coding', 'competitive', 'leetcode', 'esports', 'real-time'],
  openGraph: {
    title: 'CodeClash.ai',
    description: '1v1 real-time competitive coding arena',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-cyber-bg text-white antialiased bg-scanline">
        {/* Ambient grid overlay */}
        <div
          className="fixed inset-0 pointer-events-none bg-cyber-grid opacity-30 z-0"
          aria-hidden="true"
        />
        {/* Scan line effect */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
          <div className="absolute w-full h-px bg-gradient-to-r from-transparent via-cyber-blue/20 to-transparent animate-scan" />
        </div>

        <main className="relative z-10">{children}</main>

        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#12121a',
              border: '1px solid #1e1e2e',
              color: '#e0e0f0',
              fontFamily: 'Rajdhani, sans-serif',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#00ff88', secondary: '#0a0a0f' },
            },
            error: {
              iconTheme: { primary: '#ff2d78', secondary: '#0a0a0f' },
            },
          }}
        />
      </body>
    </html>
  );
}
