'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Globe2, Languages, Menu, Moon, Sun } from 'lucide-react'
import mark from '../../web/public/brand/lezidomain-mark.png'
import { useUi } from './providers'

const repository = 'https://github.com/lezi-fun/feok-sub'

export function Header() {
  const { t, siteName, session, theme, language, toggleTheme, setLanguage } = useUi()
  const label = session?.signedIn ? t('我的域名', 'My domains') : t('登录', 'Sign in')
  const destination = session?.signedIn ? '/domains' : '/login'

  function navLinks() {
    return <>
      <a href="/pages/documentation">{t('文档', 'Docs')}</a>
      <a href="/status">{t('状态', 'Status')}</a>
      <a href="/announcements">{t('公告', 'News')}</a>
      <a href="/domain-health">{t('域名健康', 'Domain health')}</a>
      <a href="/sponsor">{t('赞助', 'Sponsors')}</a>
      <a href={repository}>GitHub <ArrowUpRight size={13} aria-hidden /></a>
    </>
  }

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link">{t('跳到主要内容', 'Skip to content')}</a>
      <div className="container header-inner">
        <Link className="brand" href="/">
          <Image src={mark} alt="" width={30} height={30} unoptimized />
          <span>{siteName}</span>
        </Link>
        <nav className="desktop-nav" aria-label={t('主要导航', 'Main navigation')}>{navLinks()}</nav>
        <div className="header-tools">
          <button className="icon-button language-button" type="button"
            aria-label={t('切换为英文', 'Switch to Chinese')}
            onClick={() => setLanguage(language === 'zh-CN' ? 'en-US' : 'zh-CN')}>
            <Languages size={16} aria-hidden /> <span>{t('中', 'EN')}</span>
          </button>
          <button className="icon-button theme-button" type="button" onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('使用浅色主题', 'Use light theme') : t('使用深色主题', 'Use dark theme')}>
            {theme === 'dark' ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
          </button>
          <Link href={destination} className="button button-quiet">{label}</Link>
          <details className="mobile-nav">
            <summary className="icon-button" aria-label={t('打开菜单', 'Open menu')}><Menu size={21} aria-hidden /></summary>
            <nav aria-label={t('主要导航', 'Main navigation')}>{navLinks()}</nav>
          </details>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  const { siteName, t } = useUi()
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Link href="/" className="brand"><Globe2 size={18} aria-hidden />{siteName}</Link>
        <nav aria-label={t('页脚', 'Footer')}>
          <a href="/acceptable-use">{t('使用规则', 'Acceptable use')}</a>
          <a href="/report">{t('滥用举报', 'Report abuse')}</a>
          <a href="mailto:support@lezi.chat">support@lezi.chat</a>
          <a href={repository}>GitHub <ArrowUpRight size={13} aria-hidden /></a>
        </nav>
      </div>
    </footer>
  )
}
