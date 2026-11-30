import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { tidy } from './storage' // antes de tudo: arruma o espaço no aparelho
import './index.css'
import App from './App.jsx'

tidy()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
