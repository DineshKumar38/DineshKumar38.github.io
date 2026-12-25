import { useId, useRef, useState } from 'react'
import { ApiError } from '../api.js'
import { checkRequired, fromForm, toForm } from './fields.js'

export default function ItemForm({ fields, initial, submitLabel, onSubmit, onCancel, heading }) {
  const [values, setValues] = useState(() => toForm(fields, initial))
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)
  const refs = useRef({})
  const uid = useId()

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((e) => ({ ...e, [name]: '' }))
    if (notice.text) setNotice({ type: '', text: '' })
  }

  const focusFirst = (found) => {
    const first = fields.find((f) => found[f.name])
    if (first) refs.current[first.name]?.focus()
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    const found = checkRequired(fields, values)
    if (Object.keys(found).length) {
      setErrors(found)
      focusFirst(found)
      return
    }
    setSaving(true)
    try {
      const result = await onSubmit(fromForm(fields, values))
      if (result?.keepOpen) setNotice({ type: 'ok', text: result.message || 'Saved.' })
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) {
        setErrors(err.fields)
        focusFirst(err.fields)
      }
      setNotice({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="item-form" onSubmit={submit} noValidate>
      {heading && <h3 className="form-heading">{heading}</h3>}
      <div className="form-grid">
        {fields.map((f) => {
          const id = `${uid}-${f.name}`
          const errId = `${id}-err`
          const helpId = `${id}-help`
          const describedBy = [f.help ? helpId : null, errId].filter(Boolean).join(' ')
          const common = {
            id,
            ref: (el) => {
              refs.current[f.name] = el
            },
            'aria-invalid': errors[f.name] ? 'true' : undefined,
            'aria-describedby': describedBy,
          }

          if (f.type === 'checkbox') {
            return (
              <div className="field full" key={f.name}>
                <label className="check" htmlFor={id}>
                  <input type="checkbox" checked={values[f.name]} onChange={(e) => set(f.name, e.target.checked)} {...common} />
                  {f.label}
                </label>
                <p className="err" id={errId} aria-live="polite">{errors[f.name]}</p>
              </div>
            )
          }

          const multiline = f.type === 'textarea' || f.type === 'lines'
          return (
            <div className={`field${f.half ? '' : ' full'}`} key={f.name}>
              <label htmlFor={id}>
                {f.label}
                {!f.required && <span className="optional"> (optional)</span>}
              </label>
              {multiline ? (
                <textarea rows={f.rows || 3} value={values[f.name]} placeholder={f.placeholder} onChange={(e) => set(f.name, e.target.value)} {...common} />
              ) : (
                <input
                  type={f.type === 'email' || f.type === 'url' ? f.type : 'text'}
                  value={values[f.name]}
                  placeholder={f.placeholder}
                  onChange={(e) => set(f.name, e.target.value)}
                  {...common}
                />
              )}
              {f.help && <p className="help" id={helpId}>{f.help}</p>}
              <p className="err" id={errId} aria-live="polite">{errors[f.name]}</p>
            </div>
          )
        })}
      </div>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" aria-busy={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button className="btn btn-ghost" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      <p className={`notice ${notice.type}`} aria-live="polite" aria-atomic="true">{notice.text}</p>
    </form>
  )
}
