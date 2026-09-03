import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'

const AuthContext = createContext(null)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.me().then(setUser).catch(() => {}).finally(() => setLoading(false)) }, [])
  const logout = async () => { await api.logout(); setUser(null) }
  return <AuthContext.Provider value={{ user, loading, logout }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)
