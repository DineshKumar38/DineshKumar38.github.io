const TOKEN_KEY = 'portfolio-admin-token'
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message)
    this.status = status
    this.fields = fields || {}
  }
}

export const getToken = () => sessionStorage.getItem(TOKEN_KEY)
export const setToken = (token) => sessionStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY)

async function request(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let res
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and that the backend is running.", 0)
  }

  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      clearToken()
      window.dispatchEvent(new CustomEvent('admin:expired'))
    }
    throw new ApiError(data?.error || `The server returned an error (${res.status}).`, res.status, data?.fields)
  }
  return data
}

const admin = (path, options = {}) => request(`/admin${path}`, { ...options, auth: true })

export const api = {
  content: () => request('/content'),
  sendMessage: (message) => request('/messages', { method: 'POST', body: message }),

  login: (password) => request('/admin/login', { method: 'POST', body: { password } }),
  session: () => admin('/session'),
  getProfile: () => admin('/profile'),
  saveProfile: (profile) => admin('/profile', { method: 'PUT', body: profile }),
  list: (collection) => admin(`/${collection}`),
  create: (collection, item) => admin(`/${collection}`, { method: 'POST', body: item }),
  update: (collection, id, item) => admin(`/${collection}/${id}`, { method: 'PUT', body: item }),
  remove: (collection, id) => admin(`/${collection}/${id}`, { method: 'DELETE' }),
  reorder: (collection, ids) => admin(`/${collection}/order`, { method: 'PUT', body: { ids } }),
  messages: () => admin('/messages'),
  markMessage: (id, isRead) => admin(`/messages/${id}`, { method: 'PATCH', body: { is_read: isRead } }),
  deleteMessage: (id) => admin(`/messages/${id}`, { method: 'DELETE' }),
}
