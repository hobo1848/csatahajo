import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // On GitHub Actions the Pages URL is /csatahajo/; locally use relative paths.
  base: process.env.GITHUB_ACTIONS ? '/csatahajo/' : './',
})
