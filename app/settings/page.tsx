import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { SettingsForm } from '@/components/settings-form'
import { auth } from '@/lib/auth'
export default async function SettingsPage() { const session = await auth.api.getSession({ headers: await headers() }); if (!session?.user) redirect('/sign-in'); return <AppShell userName={session.user.name} title="Settings" subtitle="Manage your profile, security, and workspace preferences."><SettingsForm /></AppShell> }
