import { useEffect, useState } from 'react'
import { api } from '../api.js'
import ItemForm from './ItemForm.jsx'
import { PROFILE_FIELDS } from './fields.js'

export default function ProfileEditor() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getProfile().then(setProfile).catch((err) => setError(err.message))
  }, [])

  return (
    <section aria-labelledby="profile-title">
      <div className="panel-head">
        <div>
          <h2 id="profile-title">Profile</h2>
          <p className="panel-sub">Your name, headline and contact details across the site.</p>
        </div>
      </div>
      {error && <p className="notice error">{error}</p>}
      {!profile && !error && <p className="muted">Loading…</p>}
      {profile && (
        <div className="panel">
          <ItemForm
            fields={PROFILE_FIELDS}
            initial={profile}
            submitLabel="Save profile"
            onSubmit={async (data) => {
              const saved = await api.saveProfile(data)
              setProfile(saved)
              return { keepOpen: true, message: 'Profile saved. Reload the site to see it.' }
            }}
          />
        </div>
      )}
    </section>
  )
}
