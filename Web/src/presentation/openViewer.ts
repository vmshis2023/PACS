import { env } from '@/core/config/env'
import { sessionStore } from '@/core/auth/sessionStore'

/**
 * Mở DicomViewer trong tab mới rồi gửi studyId + token qua postMessage khi viewer báo sẵn sàng.
 * Dùng cùng tên cửa sổ để lần sau tái sử dụng tab viewer đang mở.
 */
export const openViewer = (studyId: number): boolean => {
  const token = sessionStore.get()?.accessToken
  if (!token) return false
  const origin = new URL(env.viewerUrl).origin
  const win = window.open(env.viewerUrl, 'pacs-viewer')
  if (!win) return false
  const send = () => win.postMessage({ type: 'pacs-open-study', studyId, token }, origin)
  const onReady = (e: MessageEvent) => {
    if (e.origin !== origin || e.source !== win || e.data?.type !== 'pacs-viewer-ready') return
    window.removeEventListener('message', onReady)
    send()
  }
  window.addEventListener('message', onReady)
  setTimeout(() => window.removeEventListener('message', onReady), 60000)
  return true
}
