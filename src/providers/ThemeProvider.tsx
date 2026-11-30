import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext, type ThemePreference } from '../contexts/themeContext'
const themeKey = 'dsa-prep-theme'

function readTheme(): ThemePreference {
  const preference = localStorage.getItem(themeKey)
  return preference === 'dark' || preference === 'system' ? preference : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>(readTheme)
  const setTheme = useCallback((nextTheme: ThemePreference) => {
    localStorage.setItem(themeKey, nextTheme)
    setThemeState(nextTheme)
  }, [])

  useEffect(() => {
    const colorPreference = window.matchMedia('(prefers-color-scheme: dark)')
    const applyTheme = () => {
      document.documentElement.dataset.theme =
        theme === 'system' ? (colorPreference.matches ? 'dark' : 'light') : theme
    }

    applyTheme()
    if (theme === 'system') {
      colorPreference.addEventListener('change', applyTheme)
      return () => colorPreference.removeEventListener('change', applyTheme)
    }
    return undefined
  }, [theme])

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
