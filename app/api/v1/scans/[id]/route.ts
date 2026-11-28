import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { scans } from '@/lib/db/schema'
import { hasTrustedOrigin } from '@/lib/security'

type Context = { params: Promise<{ id: string }> }
export async function GET(_request: Request, { params }: Context) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const [scan] = await db.select().from(scans).where(and(eq(scans.id, id), eq(scans.userId, session.user.id))).limit(1)
  return scan ? NextResponse.json(scan) : NextResponse.json({ error: 'Scan not found.' }, { status: 404 })
}
export async function DELETE(request: Request, { params }: Context) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: 'Untrusted request origin.' }, { status: 403 })
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const [deleted] = await db.delete(scans).where(and(eq(scans.id, id), eq(scans.userId, session.user.id))).returning({ id: scans.id })
  return deleted ? NextResponse.json({ success: true }) : NextResponse.json({ error: 'Scan not found.' }, { status: 404 })
}
