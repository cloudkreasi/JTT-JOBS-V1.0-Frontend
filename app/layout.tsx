import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Jalur Tumbuh Jobs #TumbuhBersama di JalurTumbuh Jobs | Lowongan Kerja 2027',
  description: 'Temukan jalur karier yang tepat dan kelola rekrutmen perusahaan dengan mudah.',
  icons: {
    icon: '/images/JT_icon.png?v=2',
    shortcut: '/images/JT_icon.png?v=2',
    apple: '/images/JT_icon.png?v=2',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body suppressHydrationWarning className="flex min-h-screen w-full flex-col bg-[#F8FAFC]">
        <AuthProvider>
          <Navbar />
          <main className="w-full flex-1 pt-16">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}