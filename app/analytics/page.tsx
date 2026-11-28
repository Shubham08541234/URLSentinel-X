import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { AnalyticsView } from '@/components/analytics-view'
import { auth } from '@/lib/auth'
export default async function AnalyticsPage() { const session = await auth.api.getSession({ headers: await headers() }); if (!session?.user) redirect('/sign-in'); return <AppShell userName={session.user.name} title="Analytics" subtitle="Trends and threat distribution from your saved scan records."><AnalyticsView /></AppShell> }
