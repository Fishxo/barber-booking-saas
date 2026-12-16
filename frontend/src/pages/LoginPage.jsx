import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import api from '../services/api'
import { useAdmin } from '../context/AdminContext'
import { useLanguage } from '../i18n/LanguageContext'

export default function LoginPage() {
  const { t } = useLanguage()
  const { token, role, login } = useAdmin()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (token) return <Navigate to={role === 'platform' ? '/platform' : '/admin'} replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const { data } = await api.post('/login', { username, password })
      login(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed')
    }
  }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md items-center px-5">
      <form onSubmit={submit} className="w-full border border-black/10 bg-white p-8 shadow-sm">
        <h1 className="font-serif text-4xl">{t('Owner sign in')}</h1>
        {error && <p className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
        <label className="mt-6 block text-sm font-bold">{t('Username')}<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label>
        <label className="mt-4 block text-sm font-bold">{t('Password')}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label>
        <button className="mt-6 w-full bg-black px-5 py-3 text-sm font-bold uppercase tracking-widest text-white">{t('Sign In')}</button>
      </form>
    </section>
  )
}
