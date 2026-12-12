import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteCommonjs } from '@originjs/vite-plugin-commonjs';

// Cấu hình theo recipe chính thức của Cornerstone3D cho Vite:
// - viteCommonjs(): chuyển codec glue (emscripten, CommonJS) sang ESM -> hết lỗi "no default export"
//   VÀ để worker decode nạp được codec (nếu không, worker chết -> setStack treo, ảnh đen).
// - exclude '@cornerstonejs/dicom-image-loader' khỏi prebundle (dev) để web worker load đúng.
// - worker.format 'es' vì loader spawn `new Worker(new URL(...), { type: 'module' })`.
export default defineConfig({
  plugins: [react(), viteCommonjs()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    // Ép DUY NHẤT 1 bản core/tools, tránh "Viewport is not a valid type" do nạp trùng core.
    dedupe: ['@cornerstonejs/core', '@cornerstonejs/tools', 'dicom-parser'],
  },
  optimizeDeps: {
    exclude: ['@cornerstonejs/dicom-image-loader'],
    include: ['dicom-parser'],
  },
  worker: {
    format: 'es',
  },
  server: {
    port: 5273,
    host: true,
  },
});
