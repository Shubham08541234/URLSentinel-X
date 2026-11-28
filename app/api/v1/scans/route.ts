import { and, desc, eq, ilike, sql } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { scans } from '@/lib/db/schema'

const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(10), search: z.string().max(150).default(''), classification: z.enum(['legitimate', 'phishing', 'suspicious']).optional(), sort: z.enum(['newest', 'oldest']).default('newest') })
export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
  if (!params.success) return NextResponse.json({ error: 'Invalid scan filters.' }, { status: 400 })
  const { page, limit, search, classification, sort } = params.data
  const filters = [eq(scans.userId, session.user.id)]
  if (search) filters.push(ilike(scans.url, `%${search.replace(/[\\%_]/g, '\\$&')}%`))
  if (classification) filters.push(eq(scans.classification, classification))
  const where = and(...filters)
  const [items, totalRows] = await Promise.all([
    db.select().from(scans).where(where).orderBy(sort === 'newest' ? desc(scans.createdAt) : scans.createdAt).limit(limit).offset((page - 1) * limit),
    db.select({ count: sql<number>`count(*)::int` }).from(scans).where(where),
  ])
  const total = totalRows[0]?.count ?? 0
  return NextResponse.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) })
}
