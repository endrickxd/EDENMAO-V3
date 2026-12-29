import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const api = 'http://localhost:5179'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy: { '/api': api, '/uploads': api } },
  // La API sirve el sitio compilado, así ambos comparten origen y la cookie de sesión funciona sin CORS.
  build: { outDir: '../src/Surprint.Api/wwwroot', emptyOutDir: true },
})
