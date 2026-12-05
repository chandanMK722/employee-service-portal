import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { setUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../services/api'
import {
  loginRequest,
  parseJwt,
  registerEmployeeRequest,
} from '../services/authService'

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null)

function readStoredAuth() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  const user = parseJwt(token)

  if (!user) {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    return { token: null, user: null }
  }

  return { token, user }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth())

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setAuth({ token: null, user: null })
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const data = await loginRequest({ email, password })
    const user = parseJwt(data?.token)

    if (!user) {
      throw new Error('Received an invalid or expired session token.')
    }

    localStorage.setItem(TOKEN_STORAGE_KEY, data.token)
    setAuth({ token: data.token, user })
    return user
  }, [])

  const registerEmployee = useCallback(async ({ email, password }) => {
    return registerEmployeeRequest({ email, password })
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  useEffect(() => {
    if (!auth.user?.expiresAt) {
      return undefined
    }

    const remainingMs = auth.user.expiresAt - Date.now()
    if (remainingMs <= 0) {
      const immediateTimer = setTimeout(logout, 0)
      return () => clearTimeout(immediateTimer)
    }

    const timeoutId = setTimeout(logout, Math.min(remainingMs, 2147483647))
    return () => clearTimeout(timeoutId)
  }, [auth.user, logout])

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === TOKEN_STORAGE_KEY) {
        setAuth(readStoredAuth())
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const value = useMemo(
    () => ({
      user: auth.user,
      token: auth.token,
      isAuthenticated: Boolean(auth.token && auth.user),
      login,
      registerEmployee,
      logout,
    }),
    [auth.token, auth.user, login, registerEmployee, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
