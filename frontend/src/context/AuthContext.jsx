import { useEffect, useState } from 'react'
import authService from '../services/authService'
import { TOKEN_KEY } from '../services/api'
import { AuthContext } from './authContextCore'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))
  const [initializationError, setInitializationError] = useState('')

  useEffect(() => {
    let active = true

    if (!localStorage.getItem(TOKEN_KEY)) {
      return () => {
        active = false
      }
    }

    authService
      .me()
      .then((result) => {
        if (active) setUser(result.user)
      })
      .catch((error) => {
        if (!active) return
        if (error.response?.status === 401) {
          localStorage.removeItem(TOKEN_KEY)
          setToken(null)
        } else {
          setInitializationError(
            error.response?.data?.message ||
              'Could not restore your session. Check that the backend is running.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const acceptSession = (result) => {
    localStorage.setItem(TOKEN_KEY, result.token)
    setToken(result.token)
    setUser(result.user)
    setInitializationError('')
  }

  const login = async (values) => {
    const result = await authService.login(values)
    acceptSession(result)
    return result.user
  }

  const register = async (values) => {
    const result = await authService.register(values)
    acceptSession(result)
    return result.user
  }

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }

  const value = {
    user,
    token,
    loading,
    initializationError,
    login,
    register,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
