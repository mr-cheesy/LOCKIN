import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import {
  apiFetch,
  checkBackendReady,
  getAuthToken,
  hasExplicitApiUrl,
  setAuthToken,
  warmBackend,
} from '@/lib/api'
import {
  profileService,
  settingsService,
} from '@/services/dataService'
import {
  clearDemoDatabase,
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  isDemoSessionActive,
  loadDemoDatabase,
  resetDemoDatabase,
  setDemoSessionActive,
} from '@/services/demoStore'
import { useTheme } from '@/contexts/ThemeContext'
import type { AuthUser, Profile, UserSettings } from '@/types/database'

interface AuthApiResponse {
  token?: string
  user: AuthUser
  profile: Profile
  settings: UserSettings
}

interface AuthContextValue {
  user: AuthUser | null
  profile: Profile | null
  settings: UserSettings | null
  loading: boolean
  isDemoMode: boolean
  isBackendConfigured: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (fullName: string, email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<string>
  updatePassword: (newPassword: string) => Promise<void>
  confirmPasswordResetWithToken: (
    token: string,
    newPassword: string,
  ) => Promise<void>
  updateProfile: (
    updates: Partial<
      Pick<Profile, 'full_name' | 'username' | 'bio' | 'avatar_url'>
    >,
  ) => Promise<Profile>
  uploadAvatar: (file: File) => Promise<Profile>
  updateSettings: (
    updates: Partial<
      Omit<UserSettings, 'id' | 'user_id' | 'created_at' | 'updated_at'>
    >,
  ) => Promise<UserSettings>
  deleteAccount: () => Promise<void>
  enterDemoMode: () => Promise<void>
  resetDemoData: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setTheme, setAccentColor } = useTheme()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [settings, setSettings] = useState<UserSettings | null>(null)
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false)
  const [isBackendConfigured, setIsBackendConfigured] = useState<boolean>(
    () => hasExplicitApiUrl,
  )
  const [loading, setLoading] = useState<boolean>(true)

  const applySessionPayload = useCallback(
    (payload: {
      user: AuthUser
      profile: Profile
      settings: UserSettings
      demo: boolean
    }) => {
      setUser(payload.user)
      setProfile(payload.profile)
      setSettings(payload.settings)
      setIsDemoMode(payload.demo)
      setTheme(payload.settings.theme)
      setAccentColor(payload.settings.accent_color)
    },
    [setAccentColor, setTheme],
  )

  useEffect(() => {
    let mounted = true

    async function init() {
      try {
        const token = getAuthToken()

        // If VITE_API_URL is configured (e.g. Netlify -> Render), don't block
        // public/login screens on Render free-tier cold start; pre-warm in background.
        if (hasExplicitApiUrl) {
          setIsBackendConfigured(true)
          if (token) {
            try {
              const me = await apiFetch<AuthApiResponse>('/api/auth/me')
              if (!mounted) return
              applySessionPayload({
                user: me.user,
                profile: me.profile,
                settings: me.settings,
                demo: false,
              })
              return
            } catch {
              setAuthToken(null)
            }
          } else {
            warmBackend()
          }
        } else {
          const backendLive = await checkBackendReady()
          if (!mounted) return
          setIsBackendConfigured(backendLive)

          if (backendLive && token) {
            try {
              const me = await apiFetch<AuthApiResponse>('/api/auth/me')
              if (!mounted) return
              applySessionPayload({
                user: me.user,
                profile: me.profile,
                settings: me.settings,
                demo: false,
              })
              return
            } catch {
              setAuthToken(null)
            }
          }
        }

        if (isDemoSessionActive()) {
          const dbLocal = loadDemoDatabase()
          applySessionPayload({
            user: {
              id: DEMO_USER_ID,
              email: DEMO_USER_EMAIL,
              provider: 'demo',
              emailConfirmed: true,
              createdAt: dbLocal.profile.created_at,
            },
            profile: dbLocal.profile,
            settings: dbLocal.settings,
            demo: true,
          })
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void init()
    return () => {
      mounted = false
    }
  }, [applySessionPayload])

  const enterDemoMode = useCallback(async () => {
    setAuthToken(null)
    setDemoSessionActive(true)
    const dbLocal = loadDemoDatabase()
    applySessionPayload({
      user: {
        id: DEMO_USER_ID,
        email: DEMO_USER_EMAIL,
        provider: 'demo',
        emailConfirmed: true,
        createdAt: dbLocal.profile.created_at,
      },
      profile: dbLocal.profile,
      settings: dbLocal.settings,
      demo: true,
    })
  }, [applySessionPayload])

  const resetDemoData = useCallback(async () => {
    if (!isDemoMode) return
    const dbLocal = resetDemoDatabase()
    setProfile(dbLocal.profile)
    setSettings(dbLocal.settings)
    setTheme(dbLocal.settings.theme)
    setAccentColor(dbLocal.settings.accent_color)
  }, [isDemoMode, setAccentColor, setTheme])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<AuthApiResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      if (res.token) setAuthToken(res.token)
      setDemoSessionActive(false)
      applySessionPayload({
        user: res.user,
        profile: res.profile,
        settings: res.settings,
        demo: false,
      })
    },
    [applySessionPayload],
  )

  const signUp = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await apiFetch<AuthApiResponse>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      })
      if (res.token) setAuthToken(res.token)
      setDemoSessionActive(false)
      applySessionPayload({
        user: res.user,
        profile: res.profile,
        settings: res.settings,
        demo: false,
      })
    },
    [applySessionPayload],
  )

  const signOut = useCallback(async () => {
    setAuthToken(null)
    setDemoSessionActive(false)
    setUser(null)
    setProfile(null)
    setSettings(null)
    setIsDemoMode(false)
  }, [])

  const requestPasswordReset = useCallback(async (email: string) => {
    const res = await apiFetch<{ message?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
    return (
      res.message ||
      'Reset request recorded. Connect an email provider to deliver reset links automatically.'
    )
  }, [])

  const confirmPasswordResetWithToken = useCallback(
    async (token: string, newPassword: string) => {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      })
    },
    [],
  )

  const updatePassword = useCallback(
    async (newPassword: string) => {
      if (isDemoMode) {
        throw new Error('Password changes are disabled in local Demo Mode.')
      }
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      })
    },
    [isDemoMode],
  )

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<Profile, 'full_name' | 'username' | 'bio' | 'avatar_url'>
      >,
    ) => {
      if (!user) throw new Error('Not signed in.')
      const updated = await profileService.update(user.id, updates, isDemoMode)
      setProfile(updated)
      return updated
    },
    [isDemoMode, user],
  )

  const uploadAvatar = useCallback(
    async (file: File) => {
      if (!user) throw new Error('Not signed in.')
      const dataUrl = await profileService.uploadAvatar(
        user.id,
        file,
        isDemoMode,
      )
      const updated = await profileService.update(
        user.id,
        { avatar_url: dataUrl },
        isDemoMode,
      )
      setProfile(updated)
      return updated
    },
    [isDemoMode, user],
  )

  const updateSettings = useCallback(
    async (
      updates: Partial<
        Omit<UserSettings, 'id' | 'user_id' | 'created_at' | 'updated_at'>
      >,
    ) => {
      if (!user) throw new Error('Not signed in.')
      const updated = await settingsService.update(user.id, updates, isDemoMode)
      setSettings(updated)
      if (updates.theme) setTheme(updates.theme)
      if (updates.accent_color) setAccentColor(updates.accent_color)
      return updated
    },
    [isDemoMode, setAccentColor, setTheme, user],
  )

  const deleteAccount = useCallback(async () => {
    if (!user) return
    if (isDemoMode) {
      clearDemoDatabase()
      localStorage.removeItem('lockin_active_timer_v1')
      setUser(null)
      setProfile(null)
      setSettings(null)
      setIsDemoMode(false)
      return
    }
    await apiFetch('/api/auth/account', { method: 'DELETE' })
    setAuthToken(null)
    localStorage.removeItem('lockin_active_timer_v1')
    setUser(null)
    setProfile(null)
    setSettings(null)
  }, [isDemoMode, user])

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        settings,
        loading,
        isDemoMode,
        isBackendConfigured,
        signIn,
        signUp,
        signOut,
        requestPasswordReset,
        updatePassword,
        confirmPasswordResetWithToken,
        updateProfile,
        uploadAvatar,
        updateSettings,
        deleteAccount,
        enterDemoMode,
        resetDemoData,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
