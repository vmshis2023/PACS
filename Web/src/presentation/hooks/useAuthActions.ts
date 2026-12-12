import { useMutation } from '@tanstack/react-query'
import type { LoginCredentials } from '@/domain/entities'
import { useDependencies } from '@/presentation/providers/DependencyContext'

export const useLogin = () => {
  const { login } = useDependencies()
  return useMutation({ mutationFn: (credentials: LoginCredentials) => login.execute(credentials) })
}
