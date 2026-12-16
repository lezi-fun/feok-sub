'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Activity, ArrowUpRight, ChevronRight, Gauge, Globe2, LogOut, Plus } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { LifetimeLabel } from './lifetime-label'
import { errorText, isLifetime, type Domain } from '@/lib/api'
import { useJson } from '@/lib/client'
import { Navigation } from './navigation'
import { useUi } from './providers'

export function Workspace({ children }: { children: ReactNode }) {
  const { t, session, signOut } = useUi()
  const router = useRouter()

  useEffect(() => {
    if (session?.signedIn === false) {
      router.replace('/login?next=' + encodeURIComponent(window.location.pathname + window.location.search))
    }
  }, [router, session?.signedIn])

  if (!session?.signedIn) {
    return <div className="container workspace-page" role="status">
      {session ? t('正在前往登录。', 'Opening sign-in.') : t('正在加载工作区。', 'Loading workspace.')}
    </div>
  }

  return <div className="container workspace-page">
    <nav className="workspace-nav" aria-label={t('用户工作区', 'Workspace')}>
      <Navigation mode="workspace" />
      <button type="button" className="signout" onClick={() => {
        signOut()
        window.location.assign('/')
      }}><LogOut size={15} aria-hidden />{t('退出', 'Sign out')}</button>
    </nav>
    {children}
  </div>
}

function useDomains() {
  const { session } = useUi()
  return useJson<{ domains: Domain[] }>(session?.signedIn ? '/domains' : null, true)
}

function DomainState({ status }: { status: string }) {
  const { t } = useUi()
  const labels: Record<string, string> = {
    active: t('正常', 'Active'),
    expired: t('过期', 'Expired'),
    suspended: t('停用', 'Suspended'),
    abuse: t('滥用标记', 'Flagged abuse'),
    pending: t('待激活', 'Pending'),
  }
  return <span className={status === 'active' ? 'status positive' : 'status muted'}>{labels[status] ?? status}</span>
}

function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useUi()
  return <div className="feedback error" role="alert">
    {errorText(error, t('暂时无法加载你的域名。', 'Could not load your domains.'))} <button type="button" className="text-button" onClick={retry}>{t('重试', 'Retry')}</button>
  </div>
}

function EmptyDomains() {
  const { t } = useUi()
  return <div className="panel empty-state">
    <Globe2 size={28} className="accent" aria-hidden />
    <h2>{t('你还没有域名', 'No domains yet')}</h2>
    <Link href="/" className="button button-primary"><Plus size={17} aria-hidden />{t('查找新域名', 'Find a domain')}</Link>
  </div>
}

export function Dashboard() {
  const { t, session } = useUi()
  const { data, error, loading, reload } = useDomains()
  const domains = data?.domains ?? []
  return <Workspace>
    <div className="page-title dashboard-welcome">
      <div><h1>{session?.user ? t(`你好，${session.user.username}`, `Hello, ${session.user.username}`) : t('域名概览', 'Domain overview')}</h1>
        <p className="muted">{t('查看域名配额和最近登记的域名。', 'Review your domain quota and recent registrations.')}</p></div>
      <Link className="button button-primary" href="/"><Plus size={17} aria-hidden />{t('查找新域名', 'Find a domain')}</Link>
    </div>
    {loading && <p role="status">{t('正在加载域名。', 'Loading domains.')}</p>}
    {error ? <LoadError error={error} retry={reload} /> : null}
    {data && <div className="stat-grid">
      <div className="panel stat"><span><Globe2 size={16} aria-hidden />{t('我的域名', 'My domains')}</span><strong>{domains.length} <small>/ {session?.user?.domain_quota ?? '—'}</small></strong></div>
      <div className="panel stat"><span><Activity size={16} aria-hidden />{t('正常域名', 'Active domains')}</span><strong>{domains.filter(domain => domain.status === 'active').length}</strong></div>
      <div className="panel stat"><span><Gauge size={16} aria-hidden />{t('配额剩余', 'Available slots')}</span><strong>{session?.user ? Math.max(0, session.user.domain_quota - domains.length) : '—'}</strong></div>
    </div>}
    {data && (domains.length ? <section className="panel stack recent-domains">
      <div className="section-heading"><h2>{t('最近的域名', 'Recent domains')}</h2><Link href="/domains">{t('查看全部', 'View all')} <ArrowUpRight size={14} aria-hidden /></Link></div>
      {domains.slice(0, 5).map(domain => <Link className="recent-domain" key={domain.id} href={'/domains?d=' + domain.id}>
        <span className="domain-symbol"><Globe2 size={18} aria-hidden /></span>
        <strong className="mono break-word">{domain.full_domain}</strong>
        {isLifetime(domain) && <LifetimeLabel />}<DomainState status={domain.status} />
        <ChevronRight size={16} className="muted" aria-hidden />
      </Link>)}
    </section> : <EmptyDomains />)}
  </Workspace>
}
