import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import ItemForm from './ItemForm.jsx'

export default function CollectionEditor({ collection, config }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // 'new', an item id, or null
  const [status, setStatus] = useState('')

  const load = useCallback(() => {
    setError('')
    api.list(collection).then(setItems).catch((err) => setError(err.message))
  }, [collection])

  useEffect(() => {
    setItems(null)
    setEditing(null)
    setStatus('')
    load()
  }, [load])

  const singular = config.singular
  const capital = singular.charAt(0).toUpperCase() + singular.slice(1)

  async function create(data) {
    const created = await api.create(collection, data)
    setItems((list) => [created, ...list])
    setEditing(null)
    setStatus(`${capital} added. It's at the top of the list; move it if needed.`)
  }

  async function update(id, data) {
    const saved = await api.update(collection, id, data)
    setItems((list) => list.map((i) => (i.id === id ? saved : i)))
    setEditing(null)
    setStatus(`${capital} saved.`)
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${config.title(item)}"? This can't be undone.`)) return
    try {
      await api.remove(collection, item.id)
      setItems((list) => list.filter((i) => i.id !== item.id))
      setStatus(`${capital} deleted.`)
    } catch (err) {
      setStatus(err.message)
    }
  }

  async function move(index, step) {
    const target = index + step
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    setItems(next)
    try {
      setItems(await api.reorder(collection, next.map((i) => i.id)))
      setStatus(`Moved "${config.title(next[target])}" ${step < 0 ? 'up' : 'down'}.`)
    } catch (err) {
      setStatus(err.message)
      load()
    }
  }

  return (
    <section aria-labelledby={`${collection}-title`}>
      <div className="panel-head">
        <div>
          <h2 id={`${collection}-title`}>{config.label}</h2>
          <p className="panel-sub">Shown on the site in this order, top first.</p>
        </div>
        {editing !== 'new' && items && (
          <button className="btn btn-primary" type="button" onClick={() => { setEditing('new'); setStatus('') }}>
            Add {singular}
          </button>
        )}
      </div>

      <p className="status-line" aria-live="polite">{status}</p>
      {error && (
        <p className="notice error">
          {error} <button type="button" className="link-btn" onClick={load}>Try again</button>
        </p>
      )}

      {editing === 'new' && (
        <div className="panel">
          <ItemForm
            heading={`New ${singular}`}
            fields={config.fields}
            submitLabel={`Add ${singular}`}
            onSubmit={create}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {items && items.length === 0 && editing !== 'new' && (
        <div className="panel empty">
          <p>Nothing here yet. Add your first {singular} and it appears on the site straight away.</p>
        </div>
      )}

      {items && items.length > 0 && (
        <ol className="rows">
          {items.map((item, index) =>
            editing === item.id ? (
              <li key={item.id} className="row-editing">
                <ItemForm
                  heading={`Edit ${singular}`}
                  fields={config.fields}
                  initial={item}
                  submitLabel="Save changes"
                  onSubmit={(data) => update(item.id, data)}
                  onCancel={() => setEditing(null)}
                />
              </li>
            ) : (
              <li key={item.id} className="row-item">
                <div className="row-text">
                  <p className="row-title">{config.title(item)}</p>
                  <p className="row-sub">{config.subtitle(item)}</p>
                </div>
                <div className="row-actions">
                  <button type="button" className="btn-sm" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move "${config.title(item)}" up`}>↑</button>
                  <button type="button" className="btn-sm" onClick={() => move(index, 1)} disabled={index === items.length - 1} aria-label={`Move "${config.title(item)}" down`}>↓</button>
                  <button type="button" className="btn-sm" onClick={() => { setEditing(item.id); setStatus('') }}>Edit</button>
                  <button type="button" className="btn-sm danger" onClick={() => remove(item)}>Delete</button>
                </div>
              </li>
            ),
          )}
        </ol>
      )}
      {!items && !error && <p className="muted">Loading…</p>}
    </section>
  )
}
