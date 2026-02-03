import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 5173,
    host: true // Importante para testar no celular via IP
  }
})