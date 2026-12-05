import api from './api'

export function parseJwt(token) {
  if (!token || typeof token !== 'string') {
    return null
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    return null
  }

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    )

    const payload = JSON.parse(jsonPayload)
    if (!payload.sub || !payload.role) {
      return null
    }

    const expiresAt = typeof payload.exp === 'number' ? payload.exp * 1000 : null
    if (expiresAt && expiresAt <= Date.now()) {
      return null
    }

    return {
      email: payload.sub,
      role: payload.role,
      expiresAt,
    }
  } catch {
    return null
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email) {
  return EMAIL_REGEX.test(email)
}

export function getDashboardPath(role) {
  if (role === 'ADMIN') {
    return '/admin/dashboard'
  }
  if (role === 'EMPLOYEE') {
    return '/employee/dashboard'
  }
  return '/login'
}

export async function loginRequest({ email, password }) {
  const response = await api.post('/api/auth/login', { email, password })
  return response.data
}

export async function registerEmployeeRequest({ email, password }) {
  const response = await api.post('/api/auth/register', { email, password })
  return response.data
}
