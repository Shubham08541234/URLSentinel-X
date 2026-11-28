import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { HistoryTable } from '@/components/history-table'
import { auth } from '@/lib/auth'
export default async function HistoryPage() { const session = await auth.api.getSession({ headers: await headers() }); if (!session?.user) redirect('/sign-in'); return <AppShell userName={session.user.name} title="Scan history" subtitle="Search and review your saved URL assessments."><HistoryTable /></AppShell> }
