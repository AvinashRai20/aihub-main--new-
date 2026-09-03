import { Link, NavLink, Outlet } from 'react-router-dom'
import { BrainCircuit, Compass, LogIn, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Layout() {
  const [dark, setDark] = useState(true)
  const { user, logout } = useAuth()
  return <div className={dark ? 'app dark' : 'app'}>
    <header className="topbar"><Link to="/" className="brand"><BrainCircuit size={26} /> AI HUB</Link><nav><NavLink to="/">Explore</NavLink><NavLink to="/about">About</NavLink>{user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}</nav><div className="top-actions"><button className="icon-button" onClick={() => setDark(!dark)} title="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>{user ? <button className="user-button" onClick={logout}>{user.username} · Sign out</button> : <Link className="login-link" to="/login"><LogIn size={17} /> Sign in</Link>}</div></header>
    <main><Outlet /></main>
    <footer><span>AI HUB</span><span>Curated intelligence for curious people.</span></footer>
  </div>
}
