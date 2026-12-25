import { useRef, useState } from 'react'
import { ApiError, api } from '../api.js'
import { EMAIL_RE, TOPICS, displayUrl, safeUrl } from '../constants.js'

const EMPTY = { name: '', email: '', topic: '', message: '' }
const ORDER = ['name', 'email', 'topic', 'message']
const RULES = {
  name: (v) => (v.trim() ? '' : 'Enter your name.'),
  email: (v) => (EMAIL_RE.test(v.trim()) ? '' : 'Enter an email address like name@example.com.'),
  topic: (v) => (v ? '' : 'Choose what your message is about.'),
  message: (v) => (v.trim().length >= 10 ? '' : 'Write a message of at least 10 characters.'),
}

export default function Contact({ profile, alt }) {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState({ type: '', text: '' })
  const [sending, setSending] = useState(false)
  const fieldRefs = useRef({})
  const honeypot = useRef(null)

  const github = safeUrl(profile.github_url)
  const linkedin = safeUrl(profile.linkedin_url)

  const update = (key) => (event) => {
    setValues((v) => ({ ...v, [key]: event.target.value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: '' }))
    if (notice.text) setNotice({ type: '', text: '' })
  }

  const focusFirst = (found) => {
    const first = ORDER.find((k) => found[k])
    if (first) fieldRefs.current[first]?.focus()
    return Boolean(first)
  }

  async function submit(event) {
    event.preventDefault()
    if (sending) return
    const found = {}
    ORDER.forEach((k) => {
      const message = RULES[k](values[k])
      if (message) found[k] = message
    })
    setErrors(found)
    if (focusFirst(found)) return

    setSending(true)
    setNotice({ type: '', text: '' })
    try {
      await api.sendMessage({ ...values, website: honeypot.current?.value || '' })
      setValues(EMPTY)
      setNotice({ type: 'ok', text: 'Message sent. Thanks for getting in touch!' })
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        setErrors(err.fields)
        focusFirst(err.fields)
      }
      setNotice({ type: 'error', text: err.message })
    } finally {
      setSending(false)
    }
  }

  const field = (key) => ({
    id: `contact-${key}`,
    name: key,
    value: values[key],
    onChange: update(key),
    ref: (el) => {
      fieldRefs.current[key] = el
    },
    'aria-invalid': errors[key] ? 'true' : undefined,
    'aria-describedby': `contact-${key}-err`,
  })

  return (
    <section className={`sec${alt ? ' sec-alt' : ''}`} id="contact">
      <div className="wrap contact-grid">
        <div>
          <p className="eyebrow">Contact</p>
          <h2 className="h2">Let's build something <em>open</em>.</h2>
          {profile.contact_intro && <p className="lead">{profile.contact_intro}</p>}
          <ul className="clist">
            <li><span>Email</span><a href={`mailto:${profile.email}`}>{profile.email}</a></li>
            {github && (
              <li><span>GitHub</span><a href={github} target="_blank" rel="noopener noreferrer">{displayUrl(github)}</a></li>
            )}
            {linkedin && (
              <li><span>LinkedIn</span><a href={linkedin} target="_blank" rel="noopener noreferrer">{displayUrl(linkedin)}</a></li>
            )}
            {profile.location && (
              <li><span>Location</span><p>{profile.location}</p></li>
            )}
          </ul>
          {profile.open_to_work && (
            <p className="avail"><i aria-hidden="true" />Open to new opportunities</p>
          )}
        </div>

        <form className="form" onSubmit={submit} noValidate>
          <h3>Send a message</h3>
          <div className="row2">
            <div className="field">
              <label htmlFor="contact-name">Name</label>
              <input type="text" autoComplete="name" {...field('name')} />
              <p className="err" id="contact-name-err" aria-live="polite">{errors.name}</p>
            </div>
            <div className="field">
              <label htmlFor="contact-email">Email</label>
              <input type="email" autoComplete="email" {...field('email')} />
              <p className="err" id="contact-email-err" aria-live="polite">{errors.email}</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="contact-topic">What's it about?</label>
            <select {...field('topic')}>
              <option value="">Choose a topic</option>
              {TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <p className="err" id="contact-topic-err" aria-live="polite">{errors.topic}</p>
          </div>
          <div className="field">
            <label htmlFor="contact-message">Message</label>
            <textarea {...field('message')} />
            <p className="err" id="contact-message-err" aria-live="polite">{errors.message}</p>
          </div>
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="contact-website">Leave this field empty</label>
            <input id="contact-website" ref={honeypot} type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <button className="btn btn-primary" type="submit" aria-busy={sending}>
            {sending ? 'Sending…' : 'Send message'}
          </button>
          <p className={`notice ${notice.type}`} aria-live="polite" aria-atomic="true">{notice.text}</p>
        </form>
      </div>
    </section>
  )
}
