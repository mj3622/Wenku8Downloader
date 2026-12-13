import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {},
  preload: {
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, '../src/preload/index.ts'),
          'wenku-login': resolve(__dirname, '../src/preload/wenku-login.ts'),
        },
      },
    },
  },
  renderer: {
    css: {
      postcss: resolve(__dirname),
    },
    resolve: {
      alias: {
        '@': resolve(__dirname, '../src/renderer/src'),
      },
    },
    plugins: [react()],
  },
})
