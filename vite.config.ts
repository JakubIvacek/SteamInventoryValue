import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// UI-only dev server. Serverless functions in api/ run via `npm run dev:full` (vercel dev);
// with plain `npm run dev` set VITE_API_MOCK=1 to use the fixture in src/api/mock.ts.
// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
})
