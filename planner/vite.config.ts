import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { memoryPlugin } from './scripts/memory-plugin.ts'
import { exportPlugin } from './scripts/export-plugin.ts'

// https://vite.dev/config/
// BASE_PATH is set by the GitHub Pages workflow (e.g. "/inscryption-play-helper/planner/").
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), memoryPlugin(import.meta.dirname), exportPlugin(import.meta.dirname)],
  server: { port: 5199, strictPort: true },
})
