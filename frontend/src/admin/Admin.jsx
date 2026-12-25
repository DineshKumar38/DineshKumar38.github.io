import { useCallback, useEffect, useState } from 'react'
import { api, clearToken, getToken } from '../api.js'
import { toggleTheme, useTheme } from '../theme.js'
import '../styles/admin.css'
import CollectionEditor from './CollectionEditor.jsx'
import Login from './Login.jsx'
import Messages from './Messages.jsx'
import ProfileEditor from './ProfileEditor.jsx'
import { COLLECTIONS } from './fields.js'

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'education', label: 'Education' },
  { id: 'messages', label: 'Messages' },
]

const tabFromHash = () => {
  const id = window.location.hash.replace('#', '')
  return TABS.some((t) => t.id === id) ? id : 'profile'
}

function Dashboard({ onLogout }) {
  const [tab, setTab] = useState(tabFromHash)
  const [unread, setUnread] = useState(0)
  const dark = useTheme() === 'dark'

  useEffect(() => {
    api.session().then((s) => setUnread(s.unread_messages)).catch(() => {})
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const choose = (id) => {
    window.history.replaceState(null, '', `#${id}`)
    setTab(id)
  }
  const handleUnread = useCallback((n) => setUnread(n), [])

  return (
    <div className="admin">
      <header className="admin-top">
        <p className="admin-brand"><span aria-hidden="true">&gt;_</span> Site admin</p>
        <div className="admin-top-r">
          <button type="button" className="btn-sm" onClick={toggleTheme}>{dark ? 'Light theme' : 'Dark theme'}</button>
          <a className="btn-sm" href="/" target="_blank" rel="noopener noreferrer">View site ↗</a>
          <button type="button" className="btn-sm" onClick={onLogout}>Log out</button>
        </div>
      </header>
      <div className="admin-body">
        <nav className="admin-nav" aria-label="Dashboard sections">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-current={tab === t.id ? 'page' : undefined} onClick={() => choose(t.id)}>
              <span>{t.label}</span>
              {t.id === 'messages' && unread > 0 && (
                <span className="count" aria-label={`${unread} unread`}>{unread}</span>
              )}
            </button>
          ))}
        </nav>
        <main className="admin-main">
          {tab === 'profile' && <ProfileEditor />}
          {COLLECTIONS[tab] && <CollectionEditor key={tab} collection={tab} config={COLLECTIONS[tab]} />}
          {tab === 'messages' && <Messages onUnreadChange={handleUnread} />}
        </main>
      </div>
    </div>
  )
}

export default function Admin() {
  const [state, setState] = useState(() => (getToken() ? 'checking' : 'out'))
  const [notice, setNotice] = useState('')

  useEffect(() => {
    document.title = 'Site admin'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    if (state !== 'checking') return
    api.session().then(() => setState('in')).catch(() => setState('out'))
  }, [state])

  useEffect(() => {
    const onExpired = () => {
      setNotice('Your session ended. Log in again to keep editing.')
      setState('out')
    }
    window.addEventListener('admin:expired', onExpired)
    return () => window.removeEventListener('admin:expired', onExpired)
  }, [])

  if (state === 'checking') return <p className="boot">Checking your session…</p>
  if (state === 'out') {
    return <Login notice={notice} onSuccess={() => { setNotice(''); setState('in') }} />
  }
  return (
    <Dashboard
      onLogout={() => {
        clearToken()
        setNotice('You logged out.')
        setState('out')
      }}
    />
  )
}
