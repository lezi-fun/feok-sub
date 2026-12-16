'use client'

import Image from 'next/image'
import { flushSync } from 'react-dom'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  Activity, ArrowUpRight, BookOpen, CircleUserRound, Globe2, Home, Languages,
  Heart, LogOut, Megaphone, Menu, Moon, Radio,
  Sun, X,
} from 'lucide-react'
import mark from '../public/brand/lezidomain-mark.png'
import { dashboardHref } from '@/lib/api'
import { Navigation } from './navigation'
import { useUi } from './providers'

const repository = 'https://github.com/lezi-fun/feok-sub'

function Preferences() {
  const { t, theme, language, toggleTheme, setLanguage } = useUi()
  function switchTheme(button: HTMLButtonElement) {
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      toggleTheme()
      return
    }
    const root = document.documentElement
    if (root.hasAttribute('data-theme-shift')) return
    const rect = button.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root.style.setProperty('--theme-x', x + 'px')
    root.style.setProperty('--theme-y', y + 'px')
    root.style.setProperty('--theme-radius', Math.ceil(radius) + 'px')
    root.setAttribute('data-theme-shift', '')
    const transition = document.startViewTransition(() => flushSync(toggleTheme))
    void transition.finished.finally(() => {
      root.removeAttribute('data-theme-shift')
      for (const key of ['--theme-x', '--theme-y', '--theme-radius']) root.style.removeProperty(key)
    })
  }

  return <>
    <button className="icon-button language-button" type="button"
      aria-label={t('切换为英文', 'Switch to Chinese')}
      onClick={() => setLanguage(language === 'zh-CN' ? 'en-US' : 'zh-CN')}>
      <Languages size={17} aria-hidden /> <span>{t('中', 'EN')}</span>
    </button>
    <button className="icon-button theme-button" type="button" onClick={event => switchTheme(event.currentTarget)}
      aria-label={theme === 'dark' ? t('使用浅色主题', 'Use light theme') : t('使用深色主题', 'Use dark theme')}>
      {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </button>
  </>
}

function AccountEntry() {
  const { t, session } = useUi()
  const pathname = usePathname()
  if (session?.signedIn) {
    return <Link href={dashboardHref} prefetch={false} className="dashboard-entry">
      <CircleUserRound size={18} strokeWidth={1.7} aria-hidden />{t('仪表盘', 'Dashboard')}
    </Link>
  }
  if (!session || pathname === '/login' || pathname === '/auth/callback') return null
  return <Link href="/login" className="mobile-signin">{t('登录', 'Sign in')}</Link>
}

function SiteLinks({ mobile = false }: { mobile?: boolean }) {
  const { t } = useUi()
  const path = usePathname()
  const links = [
    { href: '/pages/documentation', label: t('文档', 'Docs'), icon: BookOpen },
    { href: '/status', label: t('状态', 'Status'), icon: Radio },
    { href: '/announcements', label: t('公告', 'News'), icon: Megaphone },
    { href: '/domain-health', label: t('域名健康', 'Domain health'), icon: Activity },
    { href: '/sponsor', label: t('赞助', 'Sponsors'), icon: Heart },
  ]
  return <>
    {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href}
      aria-current={path === href || path.startsWith(href + '/') ? 'page' : undefined}
      className={mobile ? 'sheet-link' : undefined}>
      {mobile && <Icon size={18} strokeWidth={1.7} aria-hidden />}{label}
    </Link>)}
    <a href={repository} className={mobile ? 'sheet-link' : undefined}>
      {mobile && <ArrowUpRight size={18} aria-hidden />} GitHub {!mobile && <ArrowUpRight size={13} aria-hidden />}
    </a>
  </>
}

function MobileHeader() {
  const { t, siteName, session, signOut } = useUi()
  const path = usePathname()
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  function close() {
    dialog.current?.close()
  }

  useEffect(close, [path])
  useEffect(() => {
    if (open) dialog.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  }, [open])
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])

  const brand = <Link href="/" className="mobile-brand" onClick={close}>
    <Image src={mark} width={28} height={28} alt="" unoptimized />
    <span>{siteName}</span>
  </Link>

  return <header className="mobile-bar">
    <button type="button" className="menu-trigger" aria-controls="site-drawer" aria-haspopup="dialog"
      aria-label={t('菜单', 'Menu')} aria-expanded={open}
      onClick={() => { dialog.current?.showModal(); setOpen(true) }}>
      <Menu size={21} aria-hidden />
    </button>
    {brand}
    <AccountEntry />
    <dialog id="site-drawer" ref={dialog} className="mobile-sheet" aria-label={t('菜单', 'Menu')}
      onClick={event => { if (event.target === event.currentTarget) close() }} onClose={() => setOpen(false)}>
      <div className="sheet-body">
        <div className="sheet-top">
          {brand}
          <button type="button" className="menu-trigger" aria-label={t('关闭', 'Close')} onClick={close}>
            <X size={21} aria-hidden />
          </button>
        </div>
        <nav className="sheet-scroll" aria-label={t('主导航', 'Main navigation')} onClick={event => {
          if ((event.target as Element).closest('a')) close()
        }}>
          {session?.signedIn && <Navigation mode="drawer" />}
          <h2 className="sheet-heading">{t('主导航', 'Main navigation')}</h2>
          <Link href="/" aria-current={path === '/' ? 'page' : undefined} className="sheet-link">
            <Home size={18} strokeWidth={1.7} aria-hidden />{t('返回首页', 'Home')}
          </Link>
          <SiteLinks mobile />
        </nav>
        <div className="sheet-tools">
          <div className="sheet-controls"><Preferences /></div>
          {session?.signedIn && <button type="button" className="sheet-logout" onClick={() => {
            close()
            signOut()
            window.location.assign('/')
          }}><LogOut size={17} aria-hidden />{t('退出登录', 'Sign out')}</button>}
        </div>
      </div>
    </dialog>
  </header>
}

export function Header() {
  const { t, siteName } = useUi()
  return <>
    <a href="#main-content" className="skip-link">{t('跳到主要内容', 'Skip to content')}</a>
    <MobileHeader />
    <header className="site-header desktop-header">
      <div className="container header-inner">
        <Link className="brand" href="/">
          <Image src={mark} alt="" width={30} height={30} unoptimized />
          <span>{siteName}</span>
        </Link>
        <nav className="desktop-nav" aria-label={t('主要导航', 'Main navigation')}><SiteLinks /></nav>
        <div className="header-tools"><Preferences /><AccountEntry /></div>
      </div>
    </header>
  </>
}

export function Footer() {
  const { siteName, t } = useUi()
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Link href="/" className="brand"><Globe2 size={18} aria-hidden />{siteName}</Link>
        <nav aria-label={t('页脚', 'Footer')}>
          <Link href="/acceptable-use">{t('使用规则', 'Acceptable use')}</Link>
          <Link href="/report">{t('滥用举报', 'Report abuse')}</Link>
          <a href="mailto:support@lezi.chat">support@lezi.chat</a>
          <a href={repository}>GitHub <ArrowUpRight size={13} aria-hidden /></a>
        </nav>
      </div>
    </footer>
  )
}
