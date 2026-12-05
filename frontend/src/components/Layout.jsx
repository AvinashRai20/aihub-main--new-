import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BrainCircuit, LogIn, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const [dark, setDark] = useState(() => localStorage.getItem('aihub_theme') === 'dark')
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  useEffect(() => { localStorage.setItem('aihub_theme', dark ? 'dark' : 'light') }, [dark])
  const signOut = async () => {
    setError('')
    try {
      await logout()
      navigate('/')
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const closeMenu = () => setMenuOpen(false)
  return <div className={dark ? 'app dark' : 'app'}>
    <header className="topbar">
      <Link to="/" className="brand" onClick={closeMenu}><BrainCircuit size={26} /> AI HUB</Link>
      <nav className={menuOpen ? 'navigation open' : 'navigation'}>
        <NavLink to="/" onClick={closeMenu}>Explore</NavLink>
        <NavLink to="/about" onClick={closeMenu}>About</NavLink>
        {user && user.role !== 'admin' && <><NavLink to="/dashboard" onClick={closeMenu}>Dashboard</NavLink><NavLink to="/saved" onClick={closeMenu}>Saved</NavLink><NavLink to="/submit" onClick={closeMenu}>Submit a tool</NavLink></>}
        {user?.role === 'admin' && <NavLink to="/admin" onClick={closeMenu}>Admin</NavLink>}
      </nav>
      <div className="top-actions">
        <button className="icon-button" onClick={() => setDark(!dark)} title={dark ? 'Switch to light mode' : 'Switch to dark mode'} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        {user ? <button className="user-button" onClick={signOut}>{user.username} · Sign out</button> : <Link className="login-link" to="/login"><LogIn size={17} /> Sign in</Link>}
        <button className="menu-toggle icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </header>
    {error && <p className="layout-error" role="alert">{error}</p>}
    <main><Outlet /></main>
    <footer><Link to="/" className="brand"><BrainCircuit size={20} /> AI HUB</Link><span>Curated intelligence for curious people.</span><div><Link to="/about">About</Link><Link to="/submit">Submit a tool</Link></div></footer>
  </div>
}
