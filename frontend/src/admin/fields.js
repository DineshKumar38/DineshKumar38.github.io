// Form definitions for the dashboard. Keep in step with backend/app/specs.py.
// type: text (default) | textarea | email | url | checkbox | tags (comma separated) | lines (one per line)

export const PROFILE_FIELDS = [
  { name: 'name', label: 'Full name', required: true, half: true },
  { name: 'short_name', label: 'Short name', required: true, half: true, help: 'Used in the logo and in "Hello, I\'m …".' },
  { name: 'role', label: 'Role', required: true, half: true, help: 'Shown in the browser tab title.' },
  { name: 'handle', label: 'Terminal username', required: true, half: true, help: 'Lowercase letters, numbers, - or _. The home terminal types this.' },
  { name: 'headline', label: 'Headline', required: true, half: true, help: 'The first part of the big home heading.' },
  { name: 'headline_accent', label: 'Headline accent', half: true, help: 'Shown in colour and italics after the headline.' },
  { name: 'tagline', label: 'Intro line', type: 'textarea', rows: 2 },
  { name: 'email', label: 'Email', type: 'email', required: true, half: true },
  { name: 'location', label: 'Location', half: true },
  { name: 'github_url', label: 'GitHub link', type: 'url', half: true, placeholder: 'https://github.com/yourname' },
  { name: 'linkedin_url', label: 'LinkedIn link', type: 'url', half: true, placeholder: 'https://www.linkedin.com/in/yourname' },
  { name: 'contact_intro', label: 'Contact intro', type: 'textarea', rows: 2 },
  { name: 'open_to_work', label: 'Show "Open to new opportunities" in the contact section', type: 'checkbox' },
]

export const COLLECTIONS = {
  experience: {
    label: 'Experience',
    singular: 'role',
    title: (item) => `${item.role} at ${item.company}`,
    subtitle: (item) => `${item.start} – ${item.end || 'Present'}`,
    fields: [
      { name: 'company', label: 'Company', required: true, half: true },
      { name: 'role', label: 'Role', required: true, half: true },
      { name: 'employment_type', label: 'Type', half: true, placeholder: 'Full-time' },
      { name: 'location', label: 'Location', half: true, placeholder: 'City, Country' },
      { name: 'start', label: 'Start', required: true, half: true, placeholder: '2022' },
      { name: 'end', label: 'End', half: true, placeholder: '2024', help: 'Leave empty if you work here now.' },
      { name: 'description', label: 'Description', type: 'textarea', rows: 3 },
      { name: 'highlights', label: 'Highlights', type: 'lines', rows: 3, help: 'One per line. Numbers make them stronger.' },
      { name: 'tags', label: 'Skills', type: 'tags', help: 'Separate with commas, like: Linux, Bash, Docker' },
    ],
  },
  projects: {
    label: 'Projects',
    singular: 'project',
    title: (item) => item.title,
    subtitle: (item) => item.tags.join(', ') || 'No technologies listed',
    fields: [
      { name: 'title', label: 'Project name', required: true, half: true },
      { name: 'url', label: 'Project link', type: 'url', half: true, placeholder: 'https://github.com/you/project', help: 'Leave empty to hide the "View project" link.' },
      { name: 'description', label: 'Description', type: 'textarea', rows: 2, required: true, help: 'One line about what it does.' },
      { name: 'tags', label: 'Technologies', type: 'tags', help: 'Separate with commas, like: Python, Linux' },
    ],
  },
  education: {
    label: 'Education',
    singular: 'entry',
    title: (item) => `${item.qualification}, ${item.institution}`,
    subtitle: (item) => `${item.start} – ${item.end || 'Present'}`,
    fields: [
      { name: 'institution', label: 'Institution', required: true, half: true },
      { name: 'qualification', label: 'Qualification', required: true, half: true },
      { name: 'start', label: 'Start', required: true, half: true, placeholder: '2018' },
      { name: 'end', label: 'End', half: true, placeholder: '2022', help: 'Leave empty if you study here now.' },
      { name: 'description', label: 'Description', type: 'textarea', rows: 2 },
      { name: 'tags', label: 'Subjects', type: 'tags', help: 'Separate with commas.' },
    ],
  },
}

export function toForm(fields, item = {}) {
  const values = {}
  for (const f of fields) {
    const v = item[f.name]
    if (f.type === 'checkbox') values[f.name] = Boolean(v)
    else if (f.type === 'tags') values[f.name] = (v || []).join(', ')
    else if (f.type === 'lines') values[f.name] = (v || []).join('\n')
    else values[f.name] = v || ''
  }
  return values
}

export function fromForm(fields, values) {
  const data = {}
  for (const f of fields) {
    const v = values[f.name]
    if (f.type === 'checkbox') data[f.name] = Boolean(v)
    else if (f.type === 'tags') data[f.name] = v.split(',').map((s) => s.trim()).filter(Boolean)
    else if (f.type === 'lines') data[f.name] = v.split('\n').map((s) => s.trim()).filter(Boolean)
    else data[f.name] = v.trim()
  }
  return data
}

/** Quick checks before sending; the server checks everything again. */
export function checkRequired(fields, values) {
  const errors = {}
  for (const f of fields) {
    if (f.required && typeof values[f.name] === 'string' && !values[f.name].trim()) {
      errors[f.name] = `Enter ${f.label.toLowerCase()}.`
    }
  }
  return errors
}
