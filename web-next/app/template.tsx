'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

export default function Template({ children }: { children: ReactNode }) {
  const path = usePathname()
  return <div key={path} className="page-arrival">{children}</div>
}
