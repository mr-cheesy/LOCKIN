import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Pool } from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const databaseUrl = process.env.DATABASE_URL?.trim() || ''

export const isDatabaseConfigured = Boolean(databaseUrl)

const needsSsl =
  Boolean(databaseUrl) &&
  !databaseUrl.includes('localhost') &&
  !databaseUrl.includes('127.0.0.1') &&
  process.env.DATABASE_SSL !== 'false'

export const pool: Pool | null = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      ssl: needsSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
    })
  : null

let dbReady = false

export function isDatabaseReady(): boolean {
  return dbReady && Boolean(pool)
}

export async function initDatabase(): Promise<boolean> {
  if (!pool) {
    console.warn(
      '[LOCKIN] DATABASE_URL is not set. API will report database=false (Demo Mode available on frontend).',
    )
    return false
  }

  try {
    // Support running from both server/ (tsx dev) and dist-server/ (compiled prod)
    const candidatePaths = [
      path.resolve(__dirname, 'schema.sql'),
      path.resolve(__dirname, '../server/schema.sql'),
      path.resolve(process.cwd(), 'server/schema.sql'),
    ]
    const schemaPath = candidatePaths.find((p) => fs.existsSync(p))
    if (!schemaPath) {
      throw new Error('Could not locate server/schema.sql')
    }

    const sql = fs.readFileSync(schemaPath, 'utf-8')
    await pool.query(sql)
    dbReady = true
    console.log('[LOCKIN] PostgreSQL connected and schema verified.')
    return true
  } catch (err) {
    dbReady = false
    console.error('[LOCKIN] Failed to initialize PostgreSQL:', err)
    return false
  }
}

export function getPool(): Pool {
  if (!pool || !dbReady) {
    throw new Error(
      'Database is not connected. Set DATABASE_URL in your Render environment variables.',
    )
  }
  return pool
}
