import { createContext, useContext, useState } from 'react'

const AdminContext = createContext(null)

// Only decides which page to show; the server checks the signed token on every request.
const stored = () => {
  const token = localStorage.getItem('admin_token')
  return token ? { token, role: localStorage.getItem('admin_role'), slug: localStorage.getItem('admin_slug') } : null
}

export function AdminProvider({ children }) {
  const [session, setSession] = useState(stored)

  const login = ({ token, role, slug }) => {
    localStorage.setItem('admin_token', token)
    localStorage.setItem('admin_role', role)
    localStorage.setItem('admin_slug', slug || '')
    setSession({ token, role, slug })
  }

  const logout = () => {
    for (const key of ['admin_token', 'admin_role', 'admin_slug']) localStorage.removeItem(key)
    setSession(null)
  }

  return <AdminContext.Provider value={{ ...session, login, logout }}>{children}</AdminContext.Provider>
}

export function useAdmin() { return useContext(AdminContext) }
