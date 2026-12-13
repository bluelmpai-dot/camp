import { createContext, useContext, type ReactNode } from 'react'
import type { AuthApi } from './auth'

const AuthContext = createContext<AuthApi | null>(null)

export function AuthProvider({ api, children }: { readonly api: AuthApi; readonly children: ReactNode }) {
  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>
}

/** The account gate, or null when this copy of CAMP has no account service set up (the board then opens as before). */
export function useAuthGate(): AuthApi | null {
  return useContext(AuthContext)
}
