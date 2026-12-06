/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** '1' = serve fixtures from src/api/mock.ts instead of calling /api (UI-only `npm run dev`). */
  readonly VITE_API_MOCK?: string
}
