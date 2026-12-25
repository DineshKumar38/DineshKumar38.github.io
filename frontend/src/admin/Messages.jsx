import { useEffect, useState } from 'react'
import { api } from '../api.js'

const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export default function Messages({ onUnreadChange }) {
  const [messages, setMessages] = useState(null)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    api.messages().then(setMessages).catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    if (messages) onUnreadChange(messages.filter((m) => !m.is_read).length)
  }, [messages, onUnreadChange])

  async function toggleRead(message) {
    try {
      const saved = await api.markMessage(message.id, !message.is_read)
      setMessages((list) => list.map((m) => (m.id === saved.id ? saved : m)))
      setStatus(saved.is_read ? 'Marked as read.' : 'Marked as unread.')
    } catch (err) {
      setStatus(err.message)
    }
  }

  async function remove(message) {
    if (!window.confirm(`Delete the message from ${message.name}? This can't be undone.`)) return
    try {
      await api.deleteMessage(message.id)
      setMessages((list) => list.filter((m) => m.id !== message.id))
      setStatus('Message deleted.')
    } catch (err) {
      setStatus(err.message)
    }
  }

  return (
    <section aria-labelledby="messages-title">
      <div className="panel-head">
        <div>
          <h2 id="messages-title">Messages</h2>
          <p className="panel-sub">Sent from the contact form on your site, newest first.</p>
        </div>
      </div>
      <p className="status-line" aria-live="polite">{status}</p>
      {error && <p className="notice error">{error}</p>}
      {!messages && !error && <p className="muted">Loading…</p>}
      {messages && messages.length === 0 && (
        <div className="panel empty"><p>No messages yet. When someone uses your contact form, it shows up here.</p></div>
      )}
      {messages && messages.length > 0 && (
        <ul className="inbox">
          {messages.map((m) => (
            <li key={m.id} className={`msg${m.is_read ? '' : ' unread'}`}>
              <div className="msg-head">
                <div>
                  <p className="msg-from">
                    {!m.is_read && <span className="unread-dot" aria-label="Unread" />}
                    {m.name} <span className="msg-email">{m.email}</span>
                  </p>
                  <p className="msg-meta">{m.topic} · {formatDate(m.created_at)}</p>
                </div>
                <div className="row-actions">
                  <a className="btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic}`)}`}>Reply</a>
                  <button type="button" className="btn-sm" onClick={() => toggleRead(m)}>
                    {m.is_read ? 'Mark unread' : 'Mark read'}
                  </button>
                  <button type="button" className="btn-sm danger" onClick={() => remove(m)}>Delete</button>
                </div>
              </div>
              <p className="msg-body">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
