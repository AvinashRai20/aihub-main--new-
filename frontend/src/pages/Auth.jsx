import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function Auth({ mode }) {
  const isLogin = mode === 'login'
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const [form, setForm] = useState({ username: '', fullName: '', email: '', mobile: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (!isLogin && form.password !== form.confirm) return setError('Passwords do not match.')
    setBusy(true)
    try {
      if (isLogin) {
        const result = await login({ identifier: form.username, password: form.password })
        navigate(result.redirect || (result.user?.role === 'admin' ? '/admin' : '/dashboard'))
      } else {
        await api.register(form)
        navigate('/login', { state: { notice: 'Account created. Sign in to continue.' } })
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return <section className="auth-panel">
    <p className="kicker">AI Hub account</p>
    <h2>{isLogin ? 'Welcome back.' : 'Join the community.'}</h2>
    <p className="muted">{isLogin ? 'Sign in to save tools and manage your submissions.' : 'Create an account to save discoveries and share useful tools.'}</p>
    {location.state?.notice && <p className="success" role="status">{location.state.notice}</p>}
    <form className="form" onSubmit={submit}>
      {!isLogin && <label>Full name<input autoComplete="name" maxLength="100" required value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} /></label>}
      <label>{isLogin ? 'Email, username, or user ID' : 'Username'}<input autoComplete="username" maxLength="254" required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} /></label>
      {!isLogin && <label>Email address<input type="email" autoComplete="email" maxLength="254" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>}
      {!isLogin && <label>Mobile number<input type="tel" autoComplete="tel" maxLength="30" required value={form.mobile} onChange={(event) => setForm({ ...form, mobile: event.target.value })} /></label>}
      <label>Password<input type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} minLength="8" maxLength="128" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>
      {!isLogin && <label>Confirm password<input type="password" autoComplete="new-password" minLength="8" maxLength="128" required value={form.confirm} onChange={(event) => setForm({ ...form, confirm: event.target.value })} /></label>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button button-accent" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}</button>
    </form>
    <p className="muted">{isLogin ? 'New here? ' : 'Already registered? '}<Link to={isLogin ? '/register' : '/login'} className="text-link">{isLogin ? 'Create an account' : 'Sign in'}</Link></p>
  </section>
}
