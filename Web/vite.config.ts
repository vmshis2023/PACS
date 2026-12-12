import { readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Ảnh nền trang đăng nhập: mọi file AnhNen_* trong public/assets/images (cách làm giống TOBOard)
const anhNenDir = fileURLToPath(new URL('./public/assets/images', import.meta.url))
const anhNenName = /^AnhNen_.*\.(png|jpe?g|webp|gif|avif|svg|bmp)$/i

const quetAnhNen = () => {
  try {
    return readdirSync(anhNenDir, { withFileTypes: true })
      .filter((e) => e.isFile() && anhNenName.test(e.name))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }))
  } catch {
    return []
  }
}

/** Thêm / xoá ảnh AnhNen_* khi đang chạy dev → khởi động lại để nạp danh sách mới. */
const lamMoiAnhNen = (): Plugin => ({
  name: 'lam-moi-anh-nen',
  configureServer(server) {
    const refresh = (file: string) => {
      if (path.resolve(path.dirname(file)) === path.resolve(anhNenDir) && anhNenName.test(path.basename(file))) {
        void server.restart()
      }
    }
    server.watcher.on('add', refresh).on('unlink', refresh)
  },
})

// File cấu hình đơn vị (public/assets/config/*.json) app chỉ đọc lúc mở trang, không qua HMR
const configDir = fileURLToPath(new URL('./public/assets/config', import.meta.url))

/** Chạy dev: sửa / thêm / xoá file json trong public/assets/config → trình duyệt tự tải lại trang. */
const taiLaiKhiSuaConfig = (): Plugin => ({
  name: 'tai-lai-khi-sua-config',
  apply: 'serve',
  configureServer(server) {
    server.watcher.add(configDir)
    const reload = (file: string) => {
      if (path.resolve(path.dirname(file)) === path.resolve(configDir) && file.toLowerCase().endsWith('.json')) {
        server.config.logger.info(`[config] ${path.basename(file)} thay đổi → tải lại trang`, { timestamp: true })
        server.ws.send({ type: 'full-reload' })
      }
    }
    server.watcher.on('change', reload).on('add', reload).on('unlink', reload)
  },
})

// https://vite.dev/config/
export default defineConfig({
  define: {
    __ANH_NEN__: JSON.stringify(quetAnhNen()),
  },
  plugins: [react(), lamMoiAnhNen(), taiLaiKhiSuaConfig()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5174,
    // Proxy API backend khi phát triển (VITE_USE_MOCK=false)
    proxy: {
      '/api': { target: 'http://localhost:5290', changeOrigin: true },
    },
  },
})
