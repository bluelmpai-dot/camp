import { ClerkProvider, HandleSSOCallback, useAuth, useClerk, useSignIn, useSignUp, useUser } from '@clerk/react'
import { useMemo, type ReactNode } from 'react'
import { Logo } from '../../components/Logo'
import { failed, type AuthApi, type AuthResult, type AuthUser, type Credentials } from './auth'
import { AuthProvider } from './AuthContext'

/** Clerk's publishable key is public by design; the secret key never reaches the browser. */
export const CLERK_PUBLISHABLE_KEY: string = import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? ''
/** Google sends people back here; vercel.json serves the app at this path. */
export const SSO_CALLBACK_PATH = '/sso-callback'

const DONE: AuthResult = { ok: true, step: 'done' }
const VERIFY: AuthResult = { ok: true, step: 'verify' }
const UNFINISHED: AuthResult = { ok: false, message: "We couldn't finish that. Try again." }

const home = () => `${window.location.origin}/`

/** Runs a Clerk step and turns any failure, thrown or returned, into plain words. */
async function attempt(step: () => Promise<AuthResult>): Promise<AuthResult> {
  try {
    return await step()
  } catch (error) {
    console.warn('[camp] Account step failed.', error)
    return failed(error)
  }
}

type ClerkUser = NonNullable<ReturnType<typeof useUser>['user']>

function toAuthUser(user: ClerkUser): AuthUser {
  const viaGoogle = user.externalAccounts.some((account) => account.provider.includes('google'))
  return {
    name: user.fullName ?? user.firstName ?? '',
    email: user.primaryEmailAddress?.emailAddress ?? '',
    method: viaGoogle ? 'google' : 'email',
  }
}

/** Clerk's custom-flow hooks, behind CAMP's own AuthApi so the screens never touch the SDK. */
function useClerkAuthApi(): AuthApi {
  const { isLoaded, isSignedIn } = useAuth()
  const { user } = useUser()
  const { signUp } = useSignUp()
  const { signIn } = useSignIn()
  const clerk = useClerk()

  return useMemo<AuthApi>(() => {
    const finishSignUp = async () => (signUp.status === 'complete' ? ((await signUp.finalize()).error ? UNFINISHED : DONE) : UNFINISHED)
    const finishSignIn = async () => {
      const { error } = await signIn.finalize()
      return error ? failed(error) : DONE
    }

    return {
      status: !isLoaded ? 'loading' : isSignedIn ? 'signedIn' : 'signedOut',
      user: user ? toAuthUser(user) : null,

      signUp: ({ email, password }: Credentials) =>
        attempt(async () => {
          const created = await signUp.password({ emailAddress: email, password })
          if (created.error) return failed(created.error)
          if (signUp.status === 'complete') return finishSignUp()
          const sent = await signUp.verifications.sendEmailCode()
          return sent.error ? failed(sent.error) : VERIFY
        }),

      verifySignUp: (code: string) =>
        attempt(async () => {
          const { error } = await signUp.verifications.verifyEmailCode({ code })
          return error ? failed(error) : finishSignUp()
        }),

      resendSignUpCode: () =>
        attempt(async () => {
          const { error } = await signUp.verifications.sendEmailCode()
          return error ? failed(error) : VERIFY
        }),

      signIn: ({ email, password }: Credentials) =>
        attempt(async () => {
          const { error } = await signIn.password({ identifier: email, password })
          if (error) return failed(error)
          if (signIn.status === 'complete') return finishSignIn()
          // A new device, or a second step: Clerk emails a code to confirm it's really you
          if (signIn.status === 'needs_client_trust' || signIn.status === 'needs_second_factor') {
            const sent = await signIn.mfa.sendEmailCode()
            return sent.error ? failed(sent.error) : VERIFY
          }
          return UNFINISHED
        }),

      verifySignIn: (code: string) =>
        attempt(async () => {
          const { error } = await signIn.mfa.verifyEmailCode({ code })
          if (error) return failed(error)
          return signIn.status === 'complete' ? finishSignIn() : UNFINISHED
        }),

      continueWithGoogle: () =>
        attempt(async () => {
          const { error } = await signIn.sso({
            strategy: 'oauth_google',
            redirectUrl: home(),
            redirectCallbackUrl: `${window.location.origin}${SSO_CALLBACK_PATH}`,
          })
          return error ? failed(error) : DONE
        }),

      signOut: async () => {
        try {
          await clerk.signOut()
        } catch (error) {
          console.warn('[camp] Sign-out did not complete cleanly.', error)
        }
      },
    }
  }, [isLoaded, isSignedIn, user, signUp, signIn, clerk])
}

function ClerkBridge({ children }: { readonly children: ReactNode }) {
  return <AuthProvider api={useClerkAuthApi()}>{children}</AuthProvider>
}

export function ClerkAuthProvider({ children }: { readonly children: ReactNode }) {
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
      <ClerkBridge>{children}</ClerkBridge>
    </ClerkProvider>
  )
}

/** Where Google returns to: Clerk finishes the sign-in, then CAMP opens. */
export function SsoCallbackPage() {
  const backHome = () => window.location.replace(home())
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
      <main className="welcome-loading">
        <Logo className="brand-logo" />
        <p role="status">Finishing sign-in…</p>
        <HandleSSOCallback
          navigateToApp={({ decorateUrl }) => window.location.replace(decorateUrl(home()))}
          navigateToSignIn={backHome}
          navigateToSignUp={backHome}
        />
      </main>
    </ClerkProvider>
  )
}
