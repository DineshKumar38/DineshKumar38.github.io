import { Suspense, lazy, useMemo } from 'react'

// three.js is large, so it loads after the text is already on screen.
const TerminalScene = lazy(() => import('./TerminalScene.jsx'))

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function projectListing(projects) {
  let line = ''
  for (const project of projects) {
    const name = slug(project.title)
    if (!name) continue
    const next = line ? `${line}  ${name}` : name
    if (next.length > 36) break
    line = next
  }
  return line || 'nothing-here-yet'
}

function Headline({ headline, accent }) {
  const ends = /[.!?]$/
  if (accent) {
    return (
      <h1>
        {headline} <em>{accent}</em>
        {ends.test(accent) ? '' : '.'}
      </h1>
    )
  }
  const text = headline.replace(/[,;:\s]+$/, '')
  return <h1>{text}{ends.test(text) ? '' : '.'}</h1>
}

export default function Hero({ profile, projects }) {
  const handle = profile.handle || 'user'
  const listing = projectListing(projects)

  const lines = useMemo(
    () => [
      ['$ ', 'whoami', 'cmd'],
      ['', handle, 'out'],
      ['$ ', 'uname -o', 'cmd'],
      ['', 'GNU/Linux', 'out'],
      ['$ ', 'ls ~/projects', 'cmd'],
      ['', listing, 'hi'],
      ['$ ', 'git push origin main', 'cmd'],
      ['', 'done. 0 errors', 'ok'],
    ],
    [handle, listing],
  )

  const label = `A 3D terminal typing whoami, which answers ${handle}, then uname, then a list of projects: ${listing.replace(/ {2}/g, ', ')}, then git push.`

  return (
    <section className="hero" id="home">
      <div className="wrap hero-grid">
        <div>
          <p className="eyebrow">Hello, I'm {profile.short_name}</p>
          <Headline headline={profile.headline} accent={profile.headline_accent} />
          {profile.tagline && <p className="lead">{profile.tagline}</p>}
          <div className="btns">
            {projects.length > 0 && (
              <a className="btn btn-primary" href="#projects">View projects</a>
            )}
            <a className={`btn ${projects.length > 0 ? 'btn-ghost' : 'btn-primary'}`} href="#contact">
              Contact me
            </a>
          </div>
        </div>
        <div className="canvas-box">
          <Suspense fallback={<div className="canvas-fallback" aria-hidden="true" />}>
            <TerminalScene lines={lines} label={label} />
          </Suspense>
        </div>
      </div>
    </section>
  )
}
