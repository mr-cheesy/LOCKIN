import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { initDatabase, isDatabaseReady } from './db.js'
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
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    database: isDatabaseReady(),
    provider: 'render-postgres',
  })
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
