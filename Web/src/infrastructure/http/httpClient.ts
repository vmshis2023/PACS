import axios, { AxiosError } from 'axios'
import { SESSION_EXPIRED_EVENT, sessionStore } from '@/core/auth/sessionStore'
import { env } from '@/core/config/env'
import { AppError } from '@/core/errors/AppError'

export const httpClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeout,
  headers: { 'Content-Type': 'application/json' },
})

// Gắn access token cho mọi request (trừ API đăng nhập)
httpClient.interceptors.request.use((config) => {
  const token = sessionStore.get()?.accessToken
  if (token && !config.url?.startsWith('/auth/')) config.headers.Authorization = `Bearer ${token}`
  return config
})

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; title?: string }>) => {
    const status = error.response?.status
    const message = error.response?.data?.title ?? error.response?.data?.message ?? error.message
    const isAuthCall = error.config?.url?.startsWith('/auth/')

    if (!error.response) return Promise.reject(new AppError('Không thể kết nối máy chủ', 'NETWORK'))
    if (status === 401 && !isAuthCall) {
      sessionStore.clear()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    if (status === 401 || status === 403) return Promise.reject(new AppError(message, 'UNAUTHORIZED', status))
    if (status === 404) return Promise.reject(new AppError(message || 'Không tìm thấy dữ liệu', 'NOT_FOUND', status))
    if (status && status >= 400 && status < 500) return Promise.reject(new AppError(message, 'VALIDATION', status))
    return Promise.reject(new AppError(message, 'SERVER', status))
  },
)
