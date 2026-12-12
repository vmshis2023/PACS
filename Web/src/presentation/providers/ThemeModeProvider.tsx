import { useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import type { ThemeMode } from '@/presentation/theme/theme'
import { ThemeModeContext } from './ThemeModeContext'

const KEY = 'pacs.theme'

const initialMode = (): ThemeMode => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // storage bị chặn: dùng theo hệ điều hành
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const ThemeModeProvider = ({ children }: PropsWithChildren) => {
  const [mode, setModeState] = useState<ThemeMode>(initialMode)

  useEffect(() => {
    document.documentElement.dataset.theme = mode
    document.documentElement.style.colorScheme = mode
  }, [mode])

  const value = useMemo(
    () => ({
      mode,
      setMode: (next: ThemeMode) => {
        setModeState(next)
        try {
          localStorage.setItem(KEY, next)
        } catch {
          // bỏ qua
        }
      },
    }),
    [mode],
  )

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>
}
