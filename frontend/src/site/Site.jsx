import { useEffect, useState } from 'react'
import { api } from '../api.js'
import '../styles/site.css'
import Header from './Header.jsx'
import Hero from './Hero.jsx'
import Timeline from './Timeline.jsx'
import Projects from './Projects.jsx'
import Contact from './Contact.jsx'
import Footer from './Footer.jsx'

export default function Site() {
  const [content, setContent] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setError('')
    api
      .content()
      .then((data) => alive && setContent(data))
      .catch((err) => alive && setError(err.message))
    return () => {
      alive = false
    }
  }, [attempt])

  useEffect(() => {
    if (content?.profile?.name) document.title = `${content.profile.name} | ${content.profile.role}`
  }, [content])

  if (error) {
    return (
      <main className="state">
        <div>
          <p>The site couldn't load. {error}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      </main>
    )
  }
  if (!content) {
    return (
      <main className="state" aria-busy="true">
        <p>Loading…</p>
      </main>
    )
  }

  const { profile, experience, projects, education } = content

  // Only show sections that have content, and alternate their backgrounds.
  const sections = [
    experience.length && { id: 'experience', label: 'Experience' },
    projects.length && { id: 'projects', label: 'Projects' },
    education.length && { id: 'education', label: 'Education' },
    { id: 'contact', label: 'Contact' },
  ].filter(Boolean)
  const isAlt = (id) => sections.findIndex((s) => s.id === id) % 2 === 0

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header profile={profile} sections={sections} />
      <main id="main">
        <Hero profile={profile} projects={projects} />
        {experience.length > 0 && (
          <section className={`sec${isAlt('experience') ? ' sec-alt' : ''}`} id="experience">
            <div className="wrap">
              <div className="head-center">
                <p className="eyebrow">Work experience</p>
                <h2 className="h2">Where I've <em>worked</em>.</h2>
              </div>
              <Timeline kind="experience" items={experience} />
            </div>
          </section>
        )}
        {projects.length > 0 && <Projects items={projects} profile={profile} alt={isAlt('projects')} />}
        {education.length > 0 && (
          <section className={`sec${isAlt('education') ? ' sec-alt' : ''}`} id="education">
            <div className="wrap">
              <div className="head-center">
                <p className="eyebrow">Education</p>
                <h2 className="h2">Where I <em>learned</em>.</h2>
              </div>
              <Timeline kind="education" items={education} />
            </div>
          </section>
        )}
        <Contact profile={profile} alt={isAlt('contact')} />
      </main>
      <Footer profile={profile} />
    </>
  )
}
