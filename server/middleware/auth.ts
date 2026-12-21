import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthenticatedRequest extends Request {
  userId?: string
  userEmail?: string
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim()
  if (secret && secret.length >= 16) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.')
  }
  return 'lockin-local-dev-secret-change-in-production'
}

export function signAuthToken(payload: { userId: string; email: string }): string {
  return jwt.sign(
    { sub: payload.userId, email: payload.email },
    getJwtSecret(),
    { expiresIn: '30d' },
  )
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''

  if (!token) {
    res.status(401).json({ error: 'Authentication required.' })
    return
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as {
      sub?: string
      email?: string
    }
    if (!decoded.sub) {
      res.status(401).json({ error: 'Invalid authentication token.' })
      return
    }
    req.userId = decoded.sub
    req.userEmail = decoded.email || ''
    next()
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' })
  }
}

export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (token) {
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as {
        sub?: string
        email?: string
      }
      if (decoded.sub) {
        req.userId = decoded.sub
        req.userEmail = decoded.email || ''
      }
    } catch {
      // Ignore invalid token on optional-auth routes
    }
  }
  next()
}
