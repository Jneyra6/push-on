import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// ?demo shows a pretend crew, only on the local dev server (import.meta.env.DEV is false in the live build).
const Demo = import.meta.env.DEV ? lazy(() => import('./Demo').then((m) => ({ default: m.Demo }))) : null
const showDemo = Demo && new URLSearchParams(window.location.search).has('demo')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showDemo && Demo ? <Suspense fallback={null}><Demo /></Suspense> : <App />}
  </StrictMode>,
)
