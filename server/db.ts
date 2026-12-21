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
      connectionTimeoutMillis: 15_000,
    })
  : null

let dbReady = false
let lastDbError: string | null = null
let initInFlight: Promise<boolean> | null = null

export function isDatabaseReady(): boolean {
  return dbReady && Boolean(pool)
}

export function getLastDbError(): string | null {
  return dbReady ? null : lastDbError
}

async function runSchemaOnce(): Promise<boolean> {
  if (!pool) {
    lastDbError = 'DATABASE_URL environment variable is not set.'
    return false
  }

  try {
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
    lastDbError = null
    console.log('[LOCKIN] PostgreSQL connected and schema verified.')
    return true
  } catch (err) {
    dbReady = false
    lastDbError =
      err instanceof Error ? err.message : 'PostgreSQL initialization failed.'
    console.error('[LOCKIN] Failed to initialize PostgreSQL:', lastDbError)
    return false
  }
}

export async function initDatabase(maxAttempts = 5): Promise<boolean> {
  if (dbReady && pool) return true
  if (!pool) {
    console.warn(
      '[LOCKIN] DATABASE_URL is not set. API will report database=false (Demo Mode available on frontend).',
    )
    lastDbError = 'DATABASE_URL environment variable is not set.'
    return false
  }

  if (initInFlight) return initInFlight

  initInFlight = (async () => {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const ok = await runSchemaOnce()
      if (ok) return true
      if (attempt < maxAttempts) {
        const delayMs = attempt * 2000
        console.warn(
          `[LOCKIN] Retrying PostgreSQL connection in ${delayMs}ms (attempt ${attempt + 1}/${maxAttempts})...`,
        )
        await new Promise((resolve) => setTimeout(resolve, delayMs))
      }
    }
    return false
  })().finally(() => {
    initInFlight = null
  })

  return initInFlight
}

export async function ensureDatabaseReady(): Promise<boolean> {
  if (dbReady && pool) return true
  return initDatabase(1)
}

export function getPool(): Pool {
  if (!pool || !dbReady) {
    throw new Error(
      lastDbError ||
        'Database is not connected. Set DATABASE_URL in your Render environment variables.',
    )
  }
  return pool
}
