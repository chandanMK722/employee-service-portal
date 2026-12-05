import axios from 'axios'

export const TOKEN_STORAGE_KEY = 'esp_token'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const requestUrl = error.config?.url || ''

    if (status === 401 && !requestUrl.includes('/api/auth/login')) {
      unauthorizedHandler?.()
    }

    return Promise.reject(error)
  },
)

export function extractApiError(error, fallbackMessage = 'Something went wrong') {
  if (!error.response) {
    return {
      message: 'Unable to reach the server. Please check your connection.',
      fieldErrors: {},
    }
  }

  const { data, status } = error.response
  const fieldErrors =
    data?.errors && typeof data.errors === 'object' ? data.errors : {}

  if (data?.message) {
    return { message: data.message, fieldErrors }
  }

  if (status === 401) {
    return { message: 'Invalid credentials or expired session.', fieldErrors }
  }

  if (status === 403) {
    return {
      message: 'You do not have permission to perform this action.',
      fieldErrors,
    }
  }

  return { message: fallbackMessage, fieldErrors }
}

export default api
