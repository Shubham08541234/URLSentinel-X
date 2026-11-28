import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'

export function Brand({ compact = false }: { compact?: boolean }) {
  return <Link href="/" className="brand" aria-label="URL Sentinel home"><span className="brand-mark"><ShieldCheck size={20} strokeWidth={2.2} /></span>{!compact && <span>URL<span className="brand-light">SENTINEL</span></span>}</Link>
}
