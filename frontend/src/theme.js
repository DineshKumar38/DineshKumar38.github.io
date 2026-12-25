import { useSyncExternalStore } from 'react'

// One shared theme store so the header toggle and the 3D scene stay in sync.
const listeners = new Set()
const media = window.matchMedia('(prefers-color-scheme: dark)')

function read() {
  const chosen = document.documentElement.getAttribute('data-theme')
  if (chosen === 'dark' || chosen === 'light') return chosen
  return media.matches ? 'dark' : 'light'
}

function emit() {
  listeners.forEach((listener) => listener())
}

media.addEventListener('change', () => {
  if (!document.documentElement.getAttribute('data-theme')) emit()
})

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function toggleTheme() {
  const next = read() === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  try {
    localStorage.setItem('theme', next)
  } catch {
    /* storage can be blocked; the toggle still works for this visit */
  }
  emit()
}

export function useTheme() {
  return useSyncExternalStore(subscribe, read, () => 'light')
}
