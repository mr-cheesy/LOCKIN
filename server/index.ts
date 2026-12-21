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

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)

const allowedOrigin = process.env.FRONTEND_URL?.trim()
app.use(
  cors({
    origin: allowedOrigin ? allowedOrigin.split(',').map((s) => s.trim()) : true,
    credentials: true,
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
