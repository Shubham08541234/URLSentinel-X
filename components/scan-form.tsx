'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Globe2, Link2, LoaderCircle, ShieldCheck } from 'lucide-react'

export function ScanForm({ compact = false, initialValue = '' }: { compact?: boolean; initialValue?: string }) {
  const [url, setUrl] = useState(initialValue); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const router = useRouter()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('')
    if (!url.trim()) { setError('Enter a URL to start a scan.'); return }
    setBusy(true)
    try {
      const response = await fetch('/api/v1/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) })
      const data = await response.json()
      if (!response.ok) { setError(data.error ?? 'We could not analyze this URL.'); setBusy(false); return }
      router.push(`/scan/${data.id}`)
    } catch { setError('A network error interrupted the scan. Please try again.'); setBusy(false) }
  }
  return <form onSubmit={submit} className={`scan-form ${compact ? 'scan-form-compact' : ''}`}><label className="sr-only" htmlFor={compact ? 'quick-url' : 'scan-url'}>URL to analyze</label><div className="url-input-wrap"><Link2 size={18} /><input id={compact ? 'quick-url' : 'scan-url'} value={url} onChange={(event) => setUrl(event.target.value)} type="text" inputMode="url" onKeyDown={(event) => { if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault() }} placeholder="Paste a URL to analyze, e.g. https://example.com" maxLength={2048} autoComplete="url" /><span className="input-shortcut"><Globe2 size={13} /> URL</span></div><button disabled={busy} className="button button-primary scan-submit">{busy ? <><LoaderCircle className="spin" size={17} /> Analyzing</> : <>Analyze URL <ArrowRight size={16} /></>}</button>{error && <p className="scan-error" role="alert">{error}</p>}{!compact && <p className="scan-privacy"><ShieldCheck size={14} /> Your URL is inspected as text only. We never visit or fetch the submitted site.</p>}</form>
}
