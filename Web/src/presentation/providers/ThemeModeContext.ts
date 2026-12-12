import { createContext, useContext } from 'react'
import type { ThemeMode } from '@/presentation/theme/theme'

export interface ThemeModeValue {
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
}

export const ThemeModeContext = createContext<ThemeModeValue | null>(null)

export const useThemeMode = (): ThemeModeValue => {
  const ctx = useContext(ThemeModeContext)
  if (!ctx) throw new Error('useThemeMode phải được dùng bên trong <AppProviders>')
  return ctx
}
