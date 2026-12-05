import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.me().then(setUser).catch(() => {}).finally(() => setLoading(false)) }, [])
  const login = async (credentials) => {
    const result = await api.login(credentials)
    setUser(result.user)
    return result
  }
  const logout = async () => {
    await api.logout()
    setUser(null)
  }
  const updateUser = (updatedUser) => setUser(updatedUser)
  return <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
