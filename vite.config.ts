import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves this repo under /sermon-to-study/
export default defineConfig({
  plugins: [react()],
  base: '/sermon-to-study/',
})
