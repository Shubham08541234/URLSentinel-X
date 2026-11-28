'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Activity, ArrowUpRight, ChartNoAxesCombined, ChevronDown, Clock3, LayoutDashboard, LogOut, Menu, ScanLine, Settings2, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import { signOut } from '@/lib/auth-client'
import { Brand } from './brand'

const links = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/scan', label: 'Scan URL', icon: ScanLine },
  { href: '/history', label: 'Scan history', icon: Clock3 },
  { href: '/analytics', label: 'Analytics', icon: ChartNoAxesCombined },
  { href: '/settings', label: 'Settings', icon: Settings2 },
]
export function AppShell({ children, userName, title, subtitle }: { children: React.ReactNode; userName: string; title: string; subtitle: string }) {
  const pathname = usePathname(); const router = useRouter(); const [mobileOpen, setMobileOpen] = useState(false)
  async function logout() { await signOut(); router.push('/'); router.refresh() }
  return <div className="app-frame">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><Brand /><button aria-label="Close menu" className="icon-button mobile-only" onClick={() => setMobileOpen(false)}><X size={18} /></button></div>
      <div className="workspace-label">WORKSPACE <ChevronDown size={13} /></div>
      <nav className="side-nav" aria-label="Workspace navigation">{links.map(({ href, label, icon: Icon }) => <Link key={href} onClick={() => setMobileOpen(false)} href={href} className={`nav-link ${pathname === href || (href === '/scan' && pathname.startsWith('/scan/')) ? 'active' : ''}`}><Icon size={17} /><span>{label}</span>{href === '/scan' && <span className="nav-add">+</span>}</Link>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-tip"><div className="tip-icon"><ShieldCheck size={16} /></div><strong>Stay one step ahead</strong><p>Every scan adds another layer of awareness.</p><Link href="/scan">Run a new scan <ArrowUpRight size={13} /></Link></div><button onClick={logout} className="nav-link logout-link"><LogOut size={17} /><span>Sign out</span></button><div className="profile-mini"><div className="avatar">{userName.slice(0, 1).toUpperCase()}</div><span className="profile-name">{userName}</span><Activity size={14} className="profile-status" /></div></div>
    </aside>
    {mobileOpen && <button aria-label="Close navigation overlay" className="mobile-scrim" onClick={() => setMobileOpen(false)} />}
    <section className="app-main"><header className="topbar"><button aria-label="Open menu" className="icon-button mobile-only" onClick={() => setMobileOpen(true)}><Menu size={19} /></button><div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><strong>{title}</strong></div><div className="topbar-right"><span className="status-dot" />Mock analysis active<div className="avatar avatar-small">{userName.slice(0, 1).toUpperCase()}</div></div></header><main className="page-content"><div className="page-heading"><div><div className="eyebrow">SECURITY OVERVIEW</div><h1>{title}</h1><p>{subtitle}</p></div>{pathname !== '/scan' && <Link href="/scan" className="button button-primary"><ScanLine size={16} /> Scan a URL</Link>}</div>{children}</main></section>
  </div>
}
