function normalizeApiBase(raw?: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (/^https:\/\//i.test(trimmed)) return trimmed
  if (/^http:\/\//i.test(trimmed)) {
    const isLocal = /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(trimmed)
    return isLocal ? trimmed : trimmed.replace(/^http:\/\//i, 'https://')
  }
  return `https://${trimmed}`
}

const API_BASE = normalizeApiBase(
  import.meta.env.VITE_API_URL as string | undefined,
)

export const hasExplicitApiUrl = Boolean(API_BASE)

export const configuredContactEmail =
  (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || ''

const AUTH_TOKEN_KEY = 'lockin_auth_token'

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    // Ignore storage issues
  }
}

export function apiUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${clean}`
}

export async function checkBackendReady(): Promise<boolean> {
  try {
    const controller = new AbortController()
    const timeoutMs = hasExplicitApiUrl ? 45_000 : 3500
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs)
    const res = await fetch(apiUrl('/api/health'), {
      method: 'GET',
      signal: controller.signal,
    })
    window.clearTimeout(timeout)
    if (!res.ok) return false
    const data = (await res.json()) as { ok?: boolean; database?: boolean }
    return Boolean(data.ok && data.database)
  } catch {
    return false
  }
}

/** Pre-warms a sleeping Render Free Tier web service in the background. */
export function warmBackend(): void {
  if (!hasExplicitApiUrl) return
  void fetch(apiUrl('/api/health'), { method: 'GET' }).catch(() => {})
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAuthToken()
  const headers = new Headers(options.headers || {})

  if (!headers.has('Content-Type') && options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(apiUrl(path), {
    ...options,
    headers,
  })

  let body: unknown = null
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    body = await res.json().catch(() => null)
  }

  if (!res.ok) {
    const message =
      (body as { error?: string } | null)?.error ||
      `Request failed (${res.status}).`
    throw new Error(message)
  }

  return body as T
}
