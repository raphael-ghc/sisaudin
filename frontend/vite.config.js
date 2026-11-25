import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [
      react(),
      tailwindcss()
    ],
    server: {
      // As imagens dos documentos ficam em "/uploads/imagens/..." (endereço relativo, igual no nginx
      // e no JAR unificado). Em desenvolvimento o Vite repassa esse caminho ao backend.
      proxy: {
        '/uploads': {
          target: env.VITE_API_BASE || 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
  }
})
