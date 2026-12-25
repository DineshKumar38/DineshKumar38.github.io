// Must match TOPICS in backend/app/specs.py
export const TOPICS = ['Job opportunity', 'Project collaboration', 'Open source', 'Something else']

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Only allow http(s) links so stored content can never become a javascript: link. */
export function safeUrl(url) {
  return typeof url === 'string' && /^https?:\/\/[^\s<>"']+$/i.test(url) ? url : null
}

/** "https://github.com/me/" -> "github.com/me" */
export function displayUrl(url) {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '')
}
