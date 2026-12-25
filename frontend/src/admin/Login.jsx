import { useState } from 'react'
import { api, setToken } from '../api.js'

export default function Login({ onSuccess, notice }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    if (!password) {
      setError('Enter your admin password.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { token } = await api.login(password)
      setToken(token)
      onSuccess()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={submit} noValidate>
        <p className="login-mark" aria-hidden="true">&gt;_</p>
        <h1>Site admin</h1>
        <p className="panel-sub">Log in to update your portfolio.</p>
        {notice && <p className="notice ok">{notice}</p>}
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError('')
            }}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby="admin-password-err"
            autoFocus
          />
          <p className="err" id="admin-password-err" aria-live="polite">{error}</p>
        </div>
        <button className="btn btn-primary" type="submit" aria-busy={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <a className="back-link" href="/">← Back to the site</a>
      </form>
    </main>
  )
}
