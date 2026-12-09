import type { Metadata } from 'next';
import { Noto_Sans_Thai } from 'next/font/google';
import './globals.css';

const notoSansThai = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-thai',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AutoMail Pro — ระบบล็อกอินและจัดการลงทะเบียนอีเมล',
  description:
    'ระบบเข้าสู่ระบบพร้อมแดชบอร์ดจัดการลงทะเบียนอีเมลอัตโนมัติ Proxy และคัดกรองด้วย Gemini Decision 1 รองรับมือถือ',
  openGraph: {
    title: 'AutoMail Pro — ระบบล็อกอินและจัดการลงทะเบียนอีเมล',
    description:
      'ระบบเข้าสู่ระบบพร้อมแดชบอร์ดจัดการลงทะเบียนอีเมลอัตโนมัติ Proxy และคัดกรองด้วย Gemini Decision 1 รองรับมือถือ',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AutoMail Pro — ระบบล็อกอินและจัดการลงทะเบียนอีเมล',
    description:
      'ระบบเข้าสู่ระบบพร้อมแดชบอร์ดจัดการลงทะเบียนอีเมลอัตโนมัติ Proxy และคัดกรองด้วย Gemini Decision 1 รองรับมือถือ',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={notoSansThai.variable}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#f4f6f9] text-[#212529] font-sans antialiased selection:bg-[#0d6efd]/15 selection:text-[#0d6efd] overflow-x-hidden"
      >
        {children}
      </body>
    </html>
  );
}
