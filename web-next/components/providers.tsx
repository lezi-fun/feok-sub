'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError, sessionExpired, type Locale, type User } from '@/lib/api'
import { useJson } from '@/lib/client'

interface SiteConfig {
  site_name?: string
  currency_symbol?: string
  payment_configured?: boolean
  oauth?: { github?: boolean; google?: boolean; nodeloc?: boolean }
  fossbilling?: { enabled: boolean; url: string }
}

interface Session {
  signedIn: boolean
  user?: User
}

interface Ui {
  language: Locale
  t: (zh: string, en: string) => string
  setLanguage: (locale: Locale) => void
  theme: 'dark' | 'light'
  toggleTheme: () => void
  siteName: string
  currency: string
  config?: SiteConfig
  session?: Session
  signIn: (token: string) => Promise<void>
  signOut: () => void
}

const UiContext = createContext<Ui | null>(null)

export function Providers({ children }: { children: ReactNode }) {
  const [language, setLocale] = useState<Locale>('zh-CN')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [session, setSession] = useState<Session>()
  const { data: config } = useJson<SiteConfig>('/public/site-config')

  useEffect(() => {
    const savedLocale = localStorage.getItem('locale') === 'en-US' ? 'en-US' : 'zh-CN'
    const savedTheme = localStorage.getItem('theme') === 'light' ? 'light' : 'dark'
    document.documentElement.lang = savedLocale
    document.documentElement.dataset.theme = savedTheme
    setLocale(savedLocale)
    setTheme(savedTheme)

    let controller: AbortController | undefined
    function refresh() {
      controller?.abort()
      const token = localStorage.getItem('token')
      if (!token) {
        setSession({ signedIn: false })
        return
      }
      controller = new AbortController()
      const { signal } = controller
      api<User>('/user/profile', { token, signal }).then(
        user => { if (!signal.aborted && localStorage.getItem('token') === token) setSession({ signedIn: true, user }) },
        error => {
          if (signal.aborted || localStorage.getItem('token') !== token) return
          if (error instanceof ApiError && error.status === 401) {
            localStorage.removeItem('token')
            setSession({ signedIn: false })
          } else {
            setSession({ signedIn: true })
          }
        },
      )
    }

    refresh()
    const onStorage = (event: StorageEvent) => { if (event.key === 'token') refresh() }
    window.addEventListener(sessionExpired, refresh)
    window.addEventListener('storage', onStorage)

    // iPad Safari can keep the old layout width after a window resize
    // (Stage Manager / split view), leaving the page stuck narrow with
    // empty space on the right. Force a reflow on resize, and if the
    // layout viewport still disagrees with the window, reload once.
    const isIPad = /iPad/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    let resizeTimer: ReturnType<typeof setTimeout> | undefined
    const checkLayoutWidth = () => {
      // Pinch zoom and the virtual keyboard can intentionally change the visual viewport.
      if (!isIPad || (window.visualViewport?.scale ?? 1) !== 1 || window.location.pathname === '/auth/callback') return
      const root = document.documentElement
      root.style.width = '100%'
      document.body.style.width = '100%'
      void root.offsetWidth
      const layoutWidth = Math.max(root.clientWidth, document.body.getBoundingClientRect().width)
      const visualWidth = window.visualViewport?.width || window.innerWidth
      // Body can report full width while the content column stays stuck
      // narrow; check where the content actually ends.
      const content = document.querySelector('.site-content')
      const contentRight = content ? content.getBoundingClientRect().right : visualWidth
      if (Math.abs(layoutWidth - visualWidth) > 2 || Math.abs(layoutWidth - window.innerWidth) > 2 ||
        visualWidth - contentRight > 2) {
        const last = Number(sessionStorage.getItem('feok-resize-reload') || 0)
        if (Date.now() - last > 10000) {
          sessionStorage.setItem('feok-resize-reload', String(Date.now()))
          window.location.reload()
        }
      }
    }
    const onResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(checkLayoutWidth, 300)
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('orientationchange', onResize)
    window.addEventListener('pageshow', onResize)
    window.visualViewport?.addEventListener('resize', onResize)
    // The stuck-narrow state can already exist on first paint (returning
    // from split view without a resize event), so check on load too.
    const loadChecks = [100, 600, 1500].map(ms => setTimeout(checkLayoutWidth, ms))

    return () => {
      controller?.abort()
      clearTimeout(resizeTimer)
      window.removeEventListener(sessionExpired, refresh)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('orientationchange', onResize)
      window.removeEventListener('pageshow', onResize)
      window.visualViewport?.removeEventListener('resize', onResize)
      loadChecks.forEach(clearTimeout)
    }
  }, [])

  const value: Ui = {
    language,
    t: (zh, en) => language === 'zh-CN' ? zh : en,
    setLanguage(locale) {
      localStorage.setItem('locale', locale)
      document.documentElement.lang = locale
      setLocale(locale)
    },
    theme,
    toggleTheme() {
      const next = theme === 'dark' ? 'light' : 'dark'
      localStorage.setItem('theme', next)
      document.documentElement.dataset.theme = next
      setTheme(next)
    },
    siteName: config?.site_name || '乐子Domain',
    config,
    currency: config?.currency_symbol || 'NL',
    session,
    async signIn(token) {
      const user = await api<User>('/user/profile', { token, signal: AbortSignal.timeout(15000) })
      if (!user?.id) throw new Error('Invalid profile')
      localStorage.setItem('token', token)
      setSession({ signedIn: true, user })
    },
    signOut() {
      localStorage.removeItem('token')
      setSession({ signedIn: false })
    },
  }

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

export function useUi() {
  const context = useContext(UiContext)
  if (!context) throw new Error('Providers is required.')
  return context
}
