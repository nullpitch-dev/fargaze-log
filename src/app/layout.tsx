import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import NavBar from './NavBar';
import OfflineSupport from './_components/OfflineSupport';
import KeptPages from './_components/KeptPages';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});
export const metadata: Metadata = {
  title: 'FarGaze Log',
  description: 'Personal life analytics',
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100">
        {/* The menu stays at the top (Hyoje, 16 Dec, §15.24): with kept pages, a menu item can be
            tapped from anywhere on a page. Its height is --top-bar (set by NavBar). */}
        <div className="sticky top-0 z-30">
          <OfflineSupport />
          <NavBar />
        </div>
        <main className="flex-1 flex flex-col">
          {/* Kept pages (§15.24): the menu pages stay open behind each other, like tabs. */}
          <KeptPages>{children}</KeptPages>
        </main>
      </body>
    </html>
  );
}
