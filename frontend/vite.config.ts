import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8000'
const webPort = process.env.ACCOUNTABLE_WEB_PORT ?? '5173'

export default defineConfig({
  // One cache for each port, so the tests can run while the app is open.
  cacheDir: `node_modules/.vite/${webPort}`,
  plugins: [react(), tailwindcss()],
  resolve: { tsconfigPaths: true },
  server: {
    port: Number(webPort),
    strictPort: true,
    proxy: { '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: true } },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
  },
})
