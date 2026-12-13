import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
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

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element in index.html')

createRoot(root).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)
