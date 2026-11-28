'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormEvent, useState } from 'react'
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { Brand } from './brand'

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter(); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [showPassword, setShowPassword] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('')
    const data = new FormData(event.currentTarget); const email = String(data.get('email')); const password = String(data.get('password'))
    const result = mode === 'sign-up' ? await authClient.signUp.email({ email, password, name: String(data.get('name')) }) : await authClient.signIn.email({ email, password })
    if (result.error) { setError('Unable to authenticate with those details. Check your information and try again.'); setBusy(false); return }
    router.push('/dashboard'); router.refresh()
  }
  return <div className="auth-layout"><div className="auth-decoration"><Brand /><div className="auth-decoration-copy"><div className="security-orbit"><div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" /><div className="orbit-core"><ShieldCheck size={38} /></div><span className="orbit-node node-a" /><span className="orbit-node node-b" /><span className="orbit-node node-c" /></div><p>Clarity before<br />you click.</p><span>Your first line of defense against deceptive links.</span></div><div className="auth-decoration-foot">PRIVATE BY DESIGN <span>•</span> MOCK ANALYSIS ENVIRONMENT</div></div>
    <main className="auth-panel"><div className="auth-top-link"><span>Already have an account?</span> <Link href={mode === 'sign-in' ? '/sign-up' : '/sign-in'}>{mode === 'sign-in' ? 'Create account' : 'Sign in'} <ArrowRight size={14} /></Link></div><div className="auth-form-wrap"><div className="auth-kicker">URL SENTINEL ACCOUNT</div><h1>{mode === 'sign-in' ? 'Welcome back' : 'Create your account'}</h1><p className="muted">{mode === 'sign-in' ? 'Sign in to your workspace and pick up where you left off.' : 'Start building a clearer picture of the links you encounter.'}</p><form onSubmit={submit} className="auth-form">{mode === 'sign-up' && <label>Full name<input required name="name" autoComplete="name" minLength={2} maxLength={80} placeholder="Your name" /></label>}<label>Email address<input required name="email" type="email" autoComplete="email" placeholder="you@company.com" /></label><label>Password<div className="password-field"><input required name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} minLength={8} placeholder="At least 8 characters" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>{mode === 'sign-in' && <div className="forgot-row"><Link href="/forgot-password">Forgot password?</Link></div>}{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'} <ArrowRight size={16} /></button></form><div className="auth-legal">By continuing, you agree to our <a href="#privacy">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</div><div className="auth-security"><ShieldCheck size={15} /> Your credentials are protected with secure password hashing.</div></div></main></div>
}
