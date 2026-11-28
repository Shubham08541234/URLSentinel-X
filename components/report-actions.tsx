'use client'

import { useState } from 'react'
import { Check, Clipboard, Download } from 'lucide-react'
export function ReportActions({ report }: { report: Record<string, unknown> }) {
  const [copied, setCopied] = useState('')
  async function copy(value: string, label: string) { await navigator.clipboard.writeText(value); setCopied(label); window.setTimeout(() => setCopied(''), 1600) }
  function download() { const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }); const href = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = href; anchor.download = `url-sentinel-${String(report.id)}.json`; anchor.click(); URL.revokeObjectURL(href) }
  return <div className="report-actions"><button className="button button-secondary" onClick={() => copy(String(report.url), 'url')}>{copied === 'url' ? <Check size={15} /> : <Clipboard size={15} />} {copied === 'url' ? 'Copied URL' : 'Copy URL'}</button><button className="button button-secondary" onClick={() => copy(JSON.stringify(report, null, 2), 'report')}>{copied === 'report' ? <Check size={15} /> : <Clipboard size={15} />} {copied === 'report' ? 'Copied report' : 'Copy report'}</button><button className="button button-secondary" onClick={download}><Download size={15} /> Download</button></div>
}
