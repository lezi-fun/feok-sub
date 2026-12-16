'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect, useRef, ViewTransition, type ReactNode } from 'react'

let lastPath: string | undefined

// Animate navigation commits only. Query changes, DNS form edits and background
// refreshes keep their existing DOM and focus. The site header lives outside.
export default function Template({ children }: { children: ReactNode }) {
  const path = usePathname()
  const page = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Back/forward can commit synchronously, bypassing React's native transition.
    // Skip hydration and never stack a CSS animation on a captured view.
    const changed = lastPath !== undefined && lastPath !== path
    lastPath = path
    const node = page.current
    if (!changed || !node || node.style.viewTransitionName) return
    if (CSS.supports('selector(:active-view-transition)') && document.documentElement.matches(':active-view-transition')) return
    node.dataset.arrive = ''
    return () => { delete node.dataset.arrive }
  }, [path])

  return <ViewTransition key={path} name="feok-page" update="none">
    <div ref={page} className="page-arrival">{children}</div>
  </ViewTransition>
}
