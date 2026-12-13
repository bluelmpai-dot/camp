/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Application (client) ID of the Microsoft Entra app registration. Teams sync is off without it. */
  readonly VITE_MS_CLIENT_ID?: string
  /** Tenant ID or domain; defaults to "organizations" (any work or school account). */
  readonly VITE_MS_TENANT?: string
  /** OAuth 2.0 web client ID from Google Cloud. Google Calendar sync is off without it. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
  /** Clerk publishable key (public), set by the Vercel Clerk integration. Without it there is no sign-up screen. */
  readonly NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
