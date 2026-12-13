import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Clerk's publishable key arrives from the Vercel integration under this name; it is public by design.
  // Only this one exact name is exposed: CLERK_SECRET_KEY never is.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY'],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Tests never use the developer's real sign-in apps from .env.local
    env: { VITE_GOOGLE_CLIENT_ID: '', VITE_MS_CLIENT_ID: '', VITE_MS_TENANT: '', NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: '' },
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}'],
    },
  },
})
