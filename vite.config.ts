import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages project site: https://YJH31415.github.io/Tacloban.Mission/
  base: '/Tacloban.Mission/',
})