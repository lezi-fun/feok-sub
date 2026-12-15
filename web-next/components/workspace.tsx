'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ArrowUpRight, Globe2, LayoutDashboard, LogOut, Plus, Search } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { errorText, type Domain } from '@/lib/api'
import { useJson } from '@/lib/client'
import { DnsEditor } from './dns-editor'
import { Dnssec } from './dnssec'
import { useUi } from './providers'

function Workspace({ children }: { children: ReactNode }) {
  const { t, session, signOut } = useUi()
  const router = useRouter()
  const path = usePathname()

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
      <Link href="/dashboard" aria-current={path === '/dashboard' ? 'page' : undefined}><LayoutDashboard size={16} aria-hidden />{t('概览', 'Overview')}</Link>
      <Link href="/domains" aria-current={path === '/domains' ? 'page' : undefined}><Globe2 size={16} aria-hidden />{t('我的域名', 'My domains')}</Link>
      <a href="/orders">{t('订单', 'Orders')}</a>
      <a href="/profile">{t('账户', 'Account')}</a>
      {session.user?.is_admin && <a href="/admin">{t('管理后台', 'Admin')}</a>}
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
    <div className="page-title">
      <div><h1>{session?.user ? t(`你好，${session.user.username}`, `Hello, ${session.user.username}`) : t('域名概览', 'Domain overview')}</h1>
        <p className="muted">{t('查看域名配额和最近登记的域名。', 'Review your domain quota and recent registrations.')}</p></div>
      <Link className="button button-primary" href="/"><Plus size={17} aria-hidden />{t('查找新域名', 'Find a domain')}</Link>
    </div>
    {loading && <p role="status">{t('正在加载域名。', 'Loading domains.')}</p>}
    {error ? <LoadError error={error} retry={reload} /> : null}
    {data && <div className="stat-grid">
      <div className="panel stat"><span>{t('我的域名', 'My domains')}</span><strong>{domains.length} <small>/ {session?.user?.domain_quota ?? '—'}</small></strong></div>
      <div className="panel stat"><span>{t('正常域名', 'Active domains')}</span><strong>{domains.filter(domain => domain.status === 'active').length}</strong></div>
      <div className="panel stat"><span>{t('配额剩余', 'Available slots')}</span><strong>{session?.user ? Math.max(0, session.user.domain_quota - domains.length) : '—'}</strong></div>
    </div>}
    {data && (domains.length ? <section className="panel stack recent-domains">
      <div className="section-heading"><h2>{t('最近的域名', 'Recent domains')}</h2><Link href="/domains">{t('查看全部', 'View all')}</Link></div>
      {domains.slice(0, 5).map(domain => <Link className="recent-domain" key={domain.id} href={'/domains?d=' + domain.id}>
        <strong className="mono break-word">{domain.full_domain}</strong><DomainState status={domain.status} />
      </Link>)}
    </section> : <EmptyDomains />)}
  </Workspace>
}

export function Domains({ selectedId }: { selectedId?: string }) {
  const { t, language } = useUi()
  const { data, error, loading, reload } = useDomains()
  const [filter, setFilter] = useState('')
  const all = data?.domains ?? []
  const visible = all.filter(domain => domain.full_domain.toLowerCase().includes(filter.trim().toLowerCase()))
  const selected = selectedId ? all.find(domain => String(domain.id) === selectedId) : visible[0]
  const managed = selected?.use_default_nameservers &&
    selected.status !== 'abuse' && selected.status !== 'suspended'

  return <Workspace>
    <div className="page-title">
      <div><h1>{t('我的域名', 'My domains')}</h1><p className="muted">{t('查看域名状态，管理 DNS 记录。', 'Check domain status and manage DNS records.')}</p></div>
      <Link className="button button-primary" href="/"><Plus size={17} aria-hidden />{t('查找新域名', 'Find a domain')}</Link>
    </div>
    {loading && <p role="status">{t('正在加载域名。', 'Loading domains.')}</p>}
    {error ? <LoadError error={error} retry={reload} /> : null}
    {data && !all.length && <EmptyDomains />}
    {all.length > 0 && <div className="domain-workbench">
      <aside className="panel domain-sidebar">
        <label className="domain-filter"><Search size={16} aria-hidden />
          <input className="field" type="search" value={filter} onChange={event => setFilter(event.target.value)}
            placeholder={t('筛选域名', 'Filter domains')} aria-label={t('筛选域名', 'Filter domains')} />
        </label>
        <nav className="domain-list" aria-label={t('域名列表', 'Domain list')}>
          {visible.map(domain => <Link key={domain.id} href={'/domains?d=' + domain.id} scroll={false}
            aria-current={selected?.id === domain.id ? 'page' : undefined}>
            <span className="mono break-word">{domain.full_domain}</span><DomainState status={domain.status} />
          </Link>)}
          {!visible.length && <p className="muted">{t('没有符合的域名。', 'No matching domains.')}</p>}
        </nav>
      </aside>
      <div className="stack domain-detail">
        {selected ? <>
          <section className="panel stack domain-summary">
            <div className="section-heading">
              <h2 className="mono break-word">{selected.full_domain}</h2><DomainState status={selected.status} />
            </div>
            <div className="row domain-meta">
              <span>{t('到期日', 'Expires')} <b>{expiry(selected.expires_at, language)}</b></span>
              <span>{selected.use_default_nameservers
                ? t('默认名称服务器：alpha.ns.lezi.chat、bravo.ns.lezi.chat、charlie.ns.lezi.chat', 'Default nameservers: alpha.ns.lezi.chat, bravo.ns.lezi.chat, charlie.ns.lezi.chat')
                : t('自定义名称服务器', 'Custom nameservers')}</span>
            </div>
            <a className="legacy-link" href={`/domains?d=${selected.id}&legacy=1`}>
              {t('续期、转移或修改名称服务器', 'Renew, transfer or edit nameservers')} <ArrowUpRight size={15} aria-hidden />
            </a>
          </section>
          {managed ? <>
            <DnsEditor key={selected.id} domainId={selected.id} />
            <Dnssec key={'dnssec-' + selected.id} domainId={selected.id} />
          </> : <section className="panel stack">
            <h2>{t('DNS 记录', 'DNS records')}</h2>
            <p className="muted">{!selected.use_default_nameservers
              ? t('当前域名使用自定义名称服务器，请在对应服务商处编辑记录。', 'This domain uses custom nameservers. Edit records with that provider.')
              : t('此域名当前无法编辑 DNS 记录。', 'DNS editing is unavailable for this domain.')}</p>
            <a href={`/domains?d=${selected.id}&legacy=1`}>{t('打开完整域名设置', 'Open full domain settings')} <ArrowUpRight size={15} aria-hidden /></a>
          </section>}
        </> : <div className="panel muted">{t('请选择一个域名。', 'Select a domain.')}</div>}
      </div>
    </div>}
  </Workspace>
}

function expiry(date: string, language: string) {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return '—'
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(parsed)
}
