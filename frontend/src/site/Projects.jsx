import { safeUrl } from '../constants.js'

export default function Projects({ items, profile, alt }) {
  const github = safeUrl(profile.github_url)
  return (
    <section className={`sec${alt ? ' sec-alt' : ''}`} id="projects">
      <div className="wrap">
        <div className="head-center">
          <p className="eyebrow">Projects</p>
          <h2 className="h2">Things I've <em>built</em>.</h2>
        </div>
        <ol className="plist">
          {items.map((project, index) => {
            const url = safeUrl(project.url)
            return (
              <li className="prow" key={project.id}>
                <span className="num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  {project.tags.length > 0 && (
                    <ul className="chips" aria-label="Technologies">
                      {project.tags.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {url ? (
                  <a className="vp" href={url} target="_blank" rel="noopener noreferrer" aria-label={`View project: ${project.title} (opens in a new tab)`}>
                    <span className="u">View project</span>
                    <span className="ar" aria-hidden="true">→</span>
                  </a>
                ) : (
                  <span />
                )}
              </li>
            )
          })}
        </ol>
        {github && (
          <p className="more">
            <a href={github} target="_blank" rel="noopener noreferrer">More on GitHub ↗</a>
          </p>
        )}
      </div>
    </section>
  )
}
