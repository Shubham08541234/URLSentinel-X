import { and, desc, eq, gte, sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { scans } from '@/lib/db/schema'

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const since = new Date(); since.setDate(since.getDate() - 6); since.setHours(0, 0, 0, 0)
  const [summary, distributions, activity, recent] = await Promise.all([
    db.select({ total: sql<number>`count(*)::int`, phishing: sql<number>`count(*) filter (where ${scans.classification} = 'phishing')::int`, legitimate: sql<number>`count(*) filter (where ${scans.classification} = 'legitimate')::int`, suspicious: sql<number>`count(*) filter (where ${scans.classification} = 'suspicious')::int` }).from(scans).where(eq(scans.userId, session.user.id)),
    db.select({ classification: scans.classification, count: sql<number>`count(*)::int` }).from(scans).where(eq(scans.userId, session.user.id)).groupBy(scans.classification),
    db.select({ day: sql<string>`to_char(date_trunc('day', ${scans.createdAt}), 'YYYY-MM-DD')`, count: sql<number>`count(*)::int` }).from(scans).where(and(eq(scans.userId, session.user.id), gte(scans.createdAt, since))).groupBy(sql`date_trunc('day', ${scans.createdAt})`).orderBy(sql`date_trunc('day', ${scans.createdAt})`),
    db.select().from(scans).where(and(eq(scans.userId, session.user.id), eq(scans.classification, 'phishing'))).orderBy(desc(scans.createdAt)).limit(5),
  ])
  return NextResponse.json({ summary: summary[0] ?? { total: 0, phishing: 0, legitimate: 0, suspicious: 0 }, distributions, activity, recent })
}
