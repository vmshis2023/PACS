import { createContext, useContext } from 'react'
import type { Container } from '@/di/container'

export const DependencyContext = createContext<Container | null>(null)

export const useDependencies = (): Container => {
  const ctx = useContext(DependencyContext)
  if (!ctx) throw new Error('useDependencies phải được dùng bên trong <AppProviders>')
  return ctx
}
