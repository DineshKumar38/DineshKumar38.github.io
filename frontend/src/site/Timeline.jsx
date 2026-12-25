export default function Timeline({ kind, items }) {
  return (
    <ol className="timeline">
      {items.map((item) => {
        const current = kind === 'experience' && !item.end
        const title = kind === 'experience' ? item.company : item.institution
        const subtitle = kind === 'experience' ? item.role : item.qualification
        const meta = kind === 'experience' ? [item.employment_type, item.location].filter(Boolean).join(' · ') : ''
        return (
          <li key={item.id} className={`tl${current ? ' now' : ''}`}>
            <span className="dot" aria-hidden="true" />
            <p className="when">
              {item.start} – {item.end || 'Present'}
              {current && <span className="badge">Current</span>}
            </p>
            <h3>{title}</h3>
            <p className="role">{subtitle}</p>
            {meta && <p className="meta">{meta}</p>}
            {item.description && <p className="desc">{item.description}</p>}
            {item.highlights?.length > 0 && (
              <ul className="hl">
                {item.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
            {item.tags?.length > 0 && (
              <ul className="tags" aria-label="Skills">
                {item.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ol>
  )
}
