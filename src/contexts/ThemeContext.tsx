import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { AccentColor, ThemeMode } from '@/types/database'

interface ThemeContextValue {
  theme: ThemeMode
  resolvedTheme: 'dark' | 'light'
  accentColor: AccentColor
  setTheme: (theme: ThemeMode) => void
  setAccentColor: (accent: AccentColor) => void
}

const THEME_KEY = 'lockin_theme'
const ACCENT_KEY = 'lockin_accent'

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

function resolveSystemTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem(THEME_KEY) as ThemeMode | null
    return stored === 'dark' || stored === 'light' || stored === 'system'
      ? stored
      : 'dark'
  })

  const [accentColor, setAccentColorState] = useState<AccentColor>(() => {
    const stored = localStorage.getItem(ACCENT_KEY) as AccentColor | null
    if (
      stored === 'lime' ||
      stored === 'sky' ||
      stored === 'amber' ||
      stored === 'coral' ||
      stored === 'violet'
    ) {
      return stored
    }
    return 'lime'
  })

  const [resolvedTheme, setResolvedTheme] = useState<'dark' | 'light'>(() =>
    theme === 'system' ? resolveSystemTheme() : theme,
  )

  const applyThemeToDom = useCallback(
    (nextTheme: ThemeMode, nextAccent: AccentColor) => {
      const resolved =
        nextTheme === 'system' ? resolveSystemTheme() : nextTheme
      setResolvedTheme(resolved)

      const root = document.documentElement
      root.classList.toggle('dark', resolved === 'dark')
      root.classList.toggle('light', resolved === 'light')
      root.setAttribute('data-accent', nextAccent)

      const metaTheme = document.querySelector('meta[name="theme-color"]')
      if (metaTheme) {
        metaTheme.setAttribute(
          'content',
          resolved === 'dark' ? '#090909' : '#F8F8F7',
        )
      }
    },
    [],
  )

  useEffect(() => {
    applyThemeToDom(theme, accentColor)
  }, [theme, accentColor, applyThemeToDom])

  useEffect(() => {
    if (theme !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const listener = () => applyThemeToDom('system', accentColor)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [theme, accentColor, applyThemeToDom])

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme)
    localStorage.setItem(THEME_KEY, nextTheme)
  }, [])

  const setAccentColor = useCallback((nextAccent: AccentColor) => {
    setAccentColorState(nextAccent)
    localStorage.setItem(ACCENT_KEY, nextAccent)
  }, [])

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        accentColor,
        setTheme,
        setAccentColor,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return ctx
}
