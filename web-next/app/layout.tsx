import type { Metadata } from 'next'
import localFont from 'next/font/local'
import type { ReactNode } from 'react'
import { Providers } from '@/components/providers'
import { Footer, SiteNavigation } from '@/components/site-shell'
import '../features/system.css'
import '../features/details.css'
import './globals.css'
import './navigation.css'
import './motion.css'
import './domain-dialog.css'
import './choice-select.css'

const geist = localFont({
  src: [
    { path: '../public/fonts/Geist-Regular.ttf', weight: '400' },
    { path: '../public/fonts/Geist-SemiBold.ttf', weight: '600' },
    { path: '../public/fonts/Geist-Black.ttf', weight: '800 900' },
  ],
  variable: '--geist',
  display: 'swap',
})

const mono = localFont({
  src: '../public/fonts/GeistMono-Regular.ttf',
  variable: '--geist-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: '乐子Domain', template: '%s · 乐子Domain' },
  description: '查找你的二级域名，自助管理 DNS。',
  icons: {
    icon: [
      { url: '/favicon.ico?v=20261216', sizes: 'any' },
      { url: '/favicon-32x32.png?v=20261216', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png?v=20261216', sizes: '16x16', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png?v=20261216',
  },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" data-theme="dark">
      <body className={`${geist.variable} ${mono.variable}`}>
        <Providers>
          <SiteNavigation />
          <div className="site-content">
            <main id="main-content">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  )
}
