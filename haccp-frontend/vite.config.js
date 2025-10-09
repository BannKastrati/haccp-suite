import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5179,
    proxy: {
      '/api': {
        target: 'https://localhost:7053', // 🔁 shko direkt te HTTPS
        changeOrigin: true,
        secure: false, // prano certifikatë dev
      },
    },
  },
})
