import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

export const metadata: Metadata = {
  title: 'PhishShield — Explainable Phishing Awareness & Triage',
  description:
    'Static, zero-fetch phishing awareness and triage trainer. Never visits URLs, executes files, or collects credentials.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090B10] text-[#F3F5F9] antialiased flex flex-col">
        <TooltipProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-[#1E2536] bg-[#090B10] py-6 text-center text-xs text-slate-500">
            <div className="mx-auto max-w-6xl px-4">
              PhishShield — Static heuristic training tool. Never visits submitted URLs, executes files, or guarantees safety.
            </div>
          </footer>
        </TooltipProvider>
      </body>
    </html>
  );
}
