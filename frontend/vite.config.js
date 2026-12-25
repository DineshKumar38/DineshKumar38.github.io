import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// During development the Flask API runs on port 5000 and Vite forwards /api to it.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://127.0.0.1:5000' },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 800,
  },
})
