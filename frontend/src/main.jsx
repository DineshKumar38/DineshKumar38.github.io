import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/base.css'
import Site from './site/Site.jsx'

const Admin = lazy(() => import('./admin/Admin.jsx'))
const path = window.location.pathname.replace(/\/+$/, '')
const isAdmin = path === '/admin' || path.startsWith('/admin/')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={<p className="boot">Loading the dashboard…</p>}>
        <Admin />
      </Suspense>
    ) : (
      <Site />
    )}
  </StrictMode>,
)
