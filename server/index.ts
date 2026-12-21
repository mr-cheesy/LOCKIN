import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import {
  ensureDatabaseReady,
  getLastDbError,
  initDatabase,
  isDatabaseConfigured,
  isDatabaseReady,
} from './db.js'
import authRoutes from './routes/auth.js'
import workspaceRoutes from './routes/workspace.js'
import rankingsRoutes from './routes/rankings.js'

const app = express()
const port = Number(process.env.PORT || 4000)

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (trimmed === '*') return '*'
  if (/^https?:\/\//i.test(trimmed)) return trimmed.toLowerCase()
  return `https://${trimmed}`.toLowerCase()
}

const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean)

const corsOptions: cors.CorsOptions = {
  origin(requestOrigin, callback) {
    // Allow non-browser requests (health checks, curl, server-to-server)
    if (!requestOrigin) {
      callback(null, true)
      return
    }
    if (allowedOrigins.length === 0 || allowedOrigins.includes('*')) {
      callback(null, true)
      return
    }
    const normalized = normalizeOrigin(requestOrigin)
    if (allowedOrigins.includes(normalized)) {
      callback(null, true)
      return
    }
    // Also allow Netlify branch/deploy previews for the same site if configured
    const isAllowedNetlifyPreview = allowedOrigins.some((allowed) => {
      if (!allowed.endsWith('.netlify.app')) return false
      const siteHost = allowed.replace(/^https?:\/\//, '')
      const reqHost = normalized.replace(/^https?:\/\//, '')
      return reqHost.endsWith(`--${siteHost}`)
    })
    callback(null, isAllowedNetlifyPreview)
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 204,
}

app.use(cors(corsOptions))

// Handle CORS preflight cleanly before security/DB middleware
app.use((req, res, next) => {
  if (req.method === 'OPTIONS') {
    res.sendStatus(204)
    return
  }
  next()
})

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: false,
  }),
)

app.use(express.json({ limit: '4mb' }))

// Health check endpoint (used by Render health checks & frontend backend detection)
app.get('/api/health', async (_req, res) => {
  if (!isDatabaseReady() && isDatabaseConfigured) {
    await ensureDatabaseReady()
  }
  res.json({
    ok: true,
    database: isDatabaseReady(),
    hasDatabaseUrl: isDatabaseConfigured,
    error: getLastDbError(),
    provider: 'render-postgres',
  })
})

// Ensure lazy DB recovery on API requests if DB finished provisioning after boot
app.use('/api', async (req, _res, next) => {
  if (req.path !== '/health' && !isDatabaseReady() && isDatabaseConfigured) {
    await ensureDatabaseReady()
  }
  next()
})

app.use('/api/auth', authRoutes)
app.use('/api', workspaceRoutes)
app.use('/api', rankingsRoutes)

// Serve built Vite frontend in production on Render
const distDir = path.resolve(process.cwd(), 'dist')
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir))
  app.use((req, res, next) => {
    if (
      (req.method === 'GET' || req.method === 'HEAD') &&
      !req.path.startsWith('/api')
    ) {
      res.sendFile(path.join(distDir, 'index.html'))
      return
    }
    next()
  })
}

async function start() {
  await initDatabase()
  app.listen(port, '0.0.0.0', () => {
    console.log(`[LOCKIN] Server listening on port ${port}`)
  })
}

void start()
