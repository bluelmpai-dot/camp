import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { CLERK_PUBLISHABLE_KEY, ClerkAuthProvider, SSO_CALLBACK_PATH, SsoCallbackPage } from './features/auth/ClerkAuth'
import { StoreProvider } from './state/StoreProvider'
import '@fontsource/space-mono/400.css'
import '@fontsource/space-mono/700.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/features.css'
import './styles/nav.css'
import './styles/accounts.css'
import './styles/pages.css'
import './styles/themes.css'
import './styles/tour.css'
import './styles/feedback.css'
import './styles/welcome.css'
import './styles/motion.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element in index.html')

const board = (
  <StoreProvider>
    <App />
  </StoreProvider>
)

/** With an account service set up, everyone signs in first; Google returns to its own small page. */
function entry() {
  if (!CLERK_PUBLISHABLE_KEY) return board
  if (window.location.pathname === SSO_CALLBACK_PATH) return <SsoCallbackPage />
  return <ClerkAuthProvider>{board}</ClerkAuthProvider>
}

createRoot(root).render(<StrictMode>{entry()}</StrictMode>)
