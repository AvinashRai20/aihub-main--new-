import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './context/AuthContext'
import Home from './pages/Home'
import About from './pages/About'
import Auth from './pages/Auth'
import ToolDetails from './pages/ToolDetails'
import Admin from './pages/Admin'
function AdminRoute() { const { user, loading } = useAuth(); if (loading) return <div className="detail">Loading session...</div>; return user?.role === 'admin' ? <Admin /> : <Navigate to="/login" replace /> }
export default function App() { return <Routes><Route element={<Layout />}><Route path="/" element={<Home />} /><Route path="/about" element={<About />} /><Route path="/login" element={<Auth mode="login" />} /><Route path="/register" element={<Auth mode="register" />} /><Route path="/tools/:id" element={<ToolDetails />} /><Route path="/admin" element={<AdminRoute />} /><Route path="*" element={<Navigate to="/" replace />} /></Route></Routes> }
