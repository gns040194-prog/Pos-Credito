import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { tidy } from './storage' // antes de tudo: arruma o espaço no aparelho
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorScreen'
import { installErrorHandlers } from './errors'
import { startOffline } from './sw'
import { listenInstall } from './install'
import { startTheme } from './theme'

tidy()
startTheme()
installErrorHandlers()
startOffline()
listenInstall()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
