import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { scans, user } from '@/lib/db/schema'
import { hasTrustedOrigin } from '@/lib/security'

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json({ id: session.user.id, name: session.user.name, email: session.user.email })
}
export async function PATCH(request: Request) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: 'Untrusted request origin.' }, { status: 403 })
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }) }
  const parsed = z.object({ name: z.string().trim().min(2).max(80) }).safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Name must be 2–80 characters.' }, { status: 400 })
  const [profile] = await db.update(user).set({ name: parsed.data.name, updatedAt: new Date() }).where(eq(user.id, session.user.id)).returning({ id: user.id, name: user.name, email: user.email })
  return NextResponse.json(profile)
}
export async function DELETE(request: Request) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: 'Untrusted request origin.' }, { status: 403 })
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await db.transaction(async (transaction) => {
    await transaction.delete(scans).where(eq(scans.userId, session.user.id))
    await transaction.delete(user).where(eq(user.id, session.user.id))
  })
  return NextResponse.json({ success: true })
}
