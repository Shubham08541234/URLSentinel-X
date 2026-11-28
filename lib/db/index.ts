import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

const globalForPool = globalThis as unknown as { urlSentinelPool?: Pool }
export const pool = globalForPool.urlSentinelPool ?? new Pool({ connectionString: process.env.DATABASE_URL, max: 5 })
if (process.env.NODE_ENV !== 'production') globalForPool.urlSentinelPool = pool
export const db = drizzle(pool, { schema })
