'use client'

import Link from 'next/link'
import Image from 'next/image'
import mark from '../public/brand/lezidomain-mark.png'
import { useRouter } from 'next/navigation'
import { ArrowRight, CircleAlert, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { api, errorText, localReturnPath } from '@/lib/api'
import { useUi } from './providers'

const oauthReturnKey = 'feok-next-return'

function AccountCard({ title, description, children }: {
  title: string
  description: string
  children: ReactNode
}) {
  return <section className="container account-shell">
    <div className="panel account-card">
      <Image src={mark} width={54} height={54} alt="" unoptimized />
      <h1>{title}</h1>
      <p className="muted">{description}</p>
      {children}
    </div>
  </section>
}

function OAuthProgress({ opening = false, failed = false }: { opening?: boolean; failed?: boolean }) {
  const { t } = useUi()
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8000)
    return () => window.clearTimeout(timer)
  }, [])

  return <section className="oauth-stage">
    <div className="oauth-panel" role={failed ? 'alert' : 'status'}>
      <div className={failed ? 'oauth-indicator failed' : 'oauth-indicator'}>
        {failed ? <CircleAlert size={28} aria-hidden /> : <ShieldCheck size={28} aria-hidden />}
      </div>
      <h1>{failed ? t('登录未完成', 'Sign-in incomplete') : opening
        ? t('正在前往 NodeLoc', 'Opening NodeLoc') : t('正在验证账户', 'Verifying your account')}</h1>
      <p>{failed ? t('无法验证此次登录，请重新授权。', 'We could not verify this sign-in. Please try again.')
        : slow ? t('等待时间较长，你可以继续等待或返回登录。', 'This is taking longer than usual. You can wait or try again.')
        : opening ? t('请在 NodeLoc 页面确认授权。', 'Confirm access on the NodeLoc page.')
        : t('验证完成后会自动跳转。', 'You’ll be redirected automatically.')}</p>
      {(failed || slow) && <Link href="/login">{t('返回登录', 'Back to sign-in')}</Link>}
    </div>
  </section>
}

export function Login({ next, admin, register, oauthError }: {
  oauthError?: boolean
  next?: string
  admin?: boolean
  register?: boolean
}) {
  const { t, session, signIn, siteName } = useUi()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const returnTo = localReturnPath(next)
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    const reset = () => setOpening(false)
    window.addEventListener('pageshow', reset)
    return () => window.removeEventListener('pageshow', reset)
  }, [])

  useEffect(() => {
    if (session?.signedIn) router.replace(returnTo)
  }, [returnTo, router, session?.signedIn])

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    setError('')
    setBusy(true)
    try {
      const response = await api<{ token: string }>('/auth/login', {
        method: 'POST',
        body: { email: data.get('email'), password: data.get('password') },
      })
      await signIn(response.token)
    } catch (failure) {
      setError(errorText(failure, t('登录失败，请检查登录信息。', 'Could not sign in. Check your credentials.')))
    } finally {
      setBusy(false)
    }
  }

  if (opening) return <OAuthProgress opening />

  return <AccountCard
    title={register ? t('创建你的账户', 'Create your account') : t('登录 ' + siteName, 'Sign in to ' + siteName)}
    description={t('管理你的域名和 DNS 记录。', 'Manage your domains and DNS records.')}
  >
    {oauthError && <p role="alert" className="feedback error">
      {t('NodeLoc 授权未完成，请重新登录。', 'NodeLoc authorization was not completed. Please try again.')}
    </p>}
    <a className="button button-primary full-width" href="/api/auth/nodeloc"
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || event.button !== 0) return
        event.preventDefault()
        const href = event.currentTarget.href
        if (!oauthError || next) sessionStorage.setItem(oauthReturnKey, returnTo)
        setOpening(true)
        // Let the waiting screen paint before the browser starts navigation.
        requestAnimationFrame(() => requestAnimationFrame(() => window.location.assign(href)))
      }}>
      {t('使用 NodeLoc 继续', 'Continue with NodeLoc')} <ArrowRight size={17} aria-hidden />
    </a>
    {admin && <form className="form-stack" onSubmit={login}>
      <label>{t('电子邮件', 'Email')}<input type="email" name="email" autoComplete="username" required /></label>
      <label>{t('密码', 'Password')}<input type="password" name="password" autoComplete="current-password" required /></label>
      {error && <p role="alert" className="feedback error">{error}</p>}
      <button className="button button-quiet" type="submit" disabled={busy}>{busy ? t('登录中', 'Signing in') : t('邮箱登录', 'Sign in by email')}</button>
      <Link href="/forgot-password">{t('忘记密码', 'Forgot password')}</Link>
    </form>}
    {register ? <Link href={'/login?next=' + encodeURIComponent(returnTo)}>{t('已有账户？登录', 'Already have an account? Sign in')}</Link>
      : <Link href={'/register?next=' + encodeURIComponent(returnTo)}>{t('创建账户', 'Create an account')}</Link>}
    <p className="fine-print"><Link href="/acceptable-use">{t('使用规则', 'Acceptable use policy')}</Link></p>
  </AccountCard>
}

export function OAuthCallback() {
  const { signIn } = useUi()
  const router = useRouter()
  const pending = useRef<Promise<string> | null>(null)
  const navigating = useRef(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!pending.current) {
      const token = new URLSearchParams(window.location.search).get('token')
      const next = localReturnPath(sessionStorage.getItem(oauthReturnKey))
      sessionStorage.removeItem(oauthReturnKey)
      window.history.replaceState(window.history.state, '', '/auth/callback')
      pending.current = token ? signIn(token).then(() => next) : Promise.reject(new Error('No session token.'))
    }
    let mounted = true
    pending.current.then(
      next => {
        if (!mounted || navigating.current) return
        navigating.current = true
        router.replace(next)
      },
      () => { if (mounted) setFailed(true) },
    )
    return () => { mounted = false }
  }, [router, signIn])

  return <OAuthProgress failed={failed} />
}

export function PasswordForm({ reset, token }: { reset?: boolean; token?: string }) {
  const { t } = useUi()
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const title = reset ? t('重设密码', 'Reset password') : t('找回密码', 'Forgot password')
  const missingToken = reset && !token

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || missingToken) return
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (reset && password !== form.get('confirmation')) {
      setError(t('两次输入的密码不一致。', 'The two passwords differ.'))
      return
    }
    setBusy(true)
    setError('')
    try {
      await api(reset ? '/auth/reset-password' : '/auth/forgot-password', {
        method: 'POST',
        body: reset ? { token, password } : { email: String(form.get('email')).trim() },
      })
      setSent(true)
    } catch (failure) {
      setError(errorText(failure, t('暂时无法完成。请重试。', 'Could not complete the request. Try again.')))
    } finally {
      setBusy(false)
    }
  }

  return <AccountCard title={title} description={reset
    ? t('为你的账户设置一个新密码。', 'Set a new password for your account.')
    : t('提交邮箱地址以获取重设密码的链接。', 'Request a password reset link by email.')}>
    {sent ? <p className="feedback positive" role="status">{reset
      ? t('密码已更新。', 'Your password was updated.')
      : t('如果此邮箱关联账户，你会收到重设链接。', 'If this address is registered, you’ll receive a reset link.')}</p>
      : missingToken ? <p className="feedback error">{t('缺少重设令牌，请重新申请链接。', 'The reset token is missing. Request another link.')}</p>
        : <form onSubmit={submit} className="form-stack">
          {reset ? <>
            <label>{t('新密码', 'New password')}<input name="password" type="password" minLength={6} autoComplete="new-password" required /></label>
            <label>{t('确认密码', 'Confirm password')}<input name="confirmation" type="password" minLength={6} autoComplete="new-password" required /></label>
          </> : <label>{t('电子邮件', 'Email')}<input name="email" type="email" autoComplete="email" required /></label>}
          {error && <p role="alert" className="feedback error">{error}</p>}
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? t('提交中', 'Submitting') : reset ? t('保存密码', 'Save password') : t('发送重设链接', 'Send reset link')}
          </button>
        </form>}
    <Link href={missingToken ? '/forgot-password' : '/login?admin=1'}>{missingToken ? t('申请新链接', 'Request new link') : t('返回登录', 'Back to sign-in')}</Link>
  </AccountCard>
}

export function VerifyEmail({ token }: { token?: string }) {
  const { t } = useUi()
  const [status, setStatus] = useState<'pending' | 'success' | 'failed'>(token ? 'pending' : 'failed')
  const request = useRef<Promise<unknown> | null>(null)

  useEffect(() => {
    if (!token) return
    let mounted = true
    request.current ??= api('/auth/verify-email', { method: 'POST', body: { token } })
    request.current.then(
      () => { if (mounted) setStatus('success') },
      () => { if (mounted) setStatus('failed') },
    )
    return () => { mounted = false }
  }, [token])

  return <AccountCard title={t('验证电子邮件', 'Verify email')} description={
    status === 'success' ? t('邮箱已验证。', 'Your email is verified.')
      : status === 'failed' ? t('验证链接无效或已过期。', 'This verification link is invalid or expired.')
        : t('正在验证邮箱。', 'Verifying your email.')
  }>
    {status !== 'pending' && <Link href="/login" className="button button-primary">{t('返回登录', 'Back to sign-in')}</Link>}
  </AccountCard>
}
