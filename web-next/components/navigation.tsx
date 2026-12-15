'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Activity, BadgePercent, Clock, FileText, Flag, Gauge, Gift, Globe2, Handshake, HeartHandshake,
  LayoutDashboard, ListTree, Megaphone, Network, Receipt, Server, Settings, ShieldCheck,
  ShoppingCart, Ticket, User, Users, type LucideIcon,
} from 'lucide-react'
import { useUi } from './providers'
import { dashboardHref } from '@/lib/api'

type Item = [string, string, string, LucideIcon]

const workspace: Item[] = [
  ['/dashboard', '仪表盘', 'Dashboard', LayoutDashboard],
  ['/domains', '域名管理', 'Domains', Globe2],
  ['/orders', '订单', 'Orders', Receipt],
  ['/coupons', '优惠券', 'Coupons', Ticket],
  ['/invitations', '邀请', 'Invitations', Gift],
  ['/profile', '个人资料', 'Profile', User],
]
const admin: Item[] = [
  ['/admin', '概览', 'Overview', Gauge],
  ['/admin/root-domains', '根域名', 'Root domains', Network],
  ['/admin/domains', '域名', 'Domains', ListTree],
  ['/admin/pending-domains', '待激活域名', 'Pending domains', Clock],
  ['/admin/users', '用户', 'Users', Users],
  ['/admin/orders', '订单', 'Orders', ShoppingCart],
  ['/admin/coupons', '优惠券', 'Coupons', BadgePercent],
  ['/admin/announcements', '公告', 'Announcements', Megaphone],
  ['/admin/pages', '页面', 'Pages', FileText],
  ['/admin/abuse-reports', '滥用举报', 'Abuse reports', Flag],
  ['/admin/sponsors', '赞助者', 'Sponsors', HeartHandshake],
  ['/admin/partner-applications', '合作申请', 'Applications', Handshake],
  ['/admin/scan-status', '扫描状态', 'Scans', Activity],
  ['/admin/cyberpanel', '托管面板', 'CyberPanel', Server],
  ['/admin/settings', '系统设置', 'Settings', Settings],
]

export function Navigation({ mode }: { mode: 'workspace' | 'admin' | 'drawer' }) {
  const { t, session } = useUi()
  const pathname = usePathname()
  const items = (list: Item[]) => list.map(([url, zh, en, Icon]) => {
    const current = pathname === url || (url !== '/admin' && pathname.startsWith(url + '/'))
    const dashboard = url === '/dashboard'
    return <Link key={url} href={dashboard ? dashboardHref : url} prefetch={dashboard ? false : null}
      aria-current={current ? 'page' : undefined}
      className={mode === 'workspace' ? undefined : 'sheet-link'}>
      <Icon size={mode === 'workspace' ? 16 : 18} strokeWidth={1.7} aria-hidden />{t(zh, en)}
    </Link>
  })
  if (mode === 'workspace') return <>{items(workspace)}
    {session?.user?.is_admin && <Link href="/admin"><ShieldCheck size={16} aria-hidden />{t('管理后台', 'Admin')}</Link>}
  </>
  return <>
    {mode === 'drawer' && <>
      <h2 className="sheet-heading">{t('工作区', 'Workspace')}</h2>
      {items(workspace)}
    </>}
    {session?.user?.is_admin && <>
      <h2 className="sheet-heading">{t('管理后台', 'Administration')}</h2>
      {items(admin)}
    </>}
  </>
}
