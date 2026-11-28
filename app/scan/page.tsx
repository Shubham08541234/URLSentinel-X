import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { ScanForm } from '@/components/scan-form'
import { auth } from '@/lib/auth'
import { ArrowDown, Fingerprint, Globe2, LockKeyhole, ShieldCheck } from 'lucide-react'

export default async function ScanPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')
  return <AppShell userName={session.user.name} title="Scan URL" subtitle="Inspect a link before deciding whether to open it."><div className="scanner-layout"><section className="scanner-main content-card"><div className="scanner-emblem"><div><ShieldCheck size={30} /></div><span className="emblem-scan-line" /></div><span className="eyebrow">NEW URL ASSESSMENT</span><h2>What link should we inspect?</h2><p className="scanner-intro">Paste a full URL below. We&apos;ll assess its structure and return a report with the characteristics we observe.</p><ScanForm /><div className="scanner-divider"><span>WHAT TO EXPECT</span></div><div className="inspection-list"><div><Fingerprint size={16} /><span>Structural characteristics</span><span className="inspection-check">INCLUDED</span></div><div><Globe2 size={16} /><span>Hostname &amp; protocol signals</span><span className="inspection-check">INCLUDED</span></div><div><LockKeyhole size={16} /><span>Site is never opened or fetched</span><span className="inspection-check">PRIVATE</span></div></div></section><aside className="scanner-aside"><div className="content-card aside-card"><span className="eyebrow">ABOUT THIS SCAN</span><h3>A little context goes a long way.</h3><p>URL characteristics can help identify things worth reviewing, but they don&apos;t prove that a site is harmful—or safe.</p><div className="aside-callout"><ShieldCheck size={16} /><span>Use this assessment alongside your own judgment and trusted security tools.</span></div></div><div className="mock-disclosure"><span className="disclosure-dot" /><div><b>Mock prediction provider</b><p>The Transformer model is an upcoming integration. Current classifications are simulated and clearly identified in every report.</p></div></div></aside></div></AppShell>
}
