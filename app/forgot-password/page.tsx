import Link from 'next/link'
import { ArrowLeft, Mail } from 'lucide-react'
import { Brand } from '@/components/brand'
export default function ForgotPasswordPage() { return <main className="forgot-page"><header><Brand /></header><section className="forgot-card"><div className="forgot-icon"><Mail size={22} /></div><span className="eyebrow">ACCOUNT SUPPORT</span><h1>Password recovery</h1><p>Password reset email delivery is not configured for this research preview. Please contact your workspace administrator to recover access.</p><Link href="/sign-in" className="button button-secondary"><ArrowLeft size={15} /> Back to sign in</Link></section></main> }
