import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './context/AuthContext'
import Home from './pages/Home'
import About from './pages/About'
import Auth from './pages/Auth'
import ToolDetails from './pages/ToolDetails'
import Admin from './pages/Admin'
import Dashboard from './pages/Dashboard'
import SavedTools from './pages/SavedTools'
import SubmitTool from './pages/SubmitTool'

function ProtectedRoute({ children, admin = false }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="detail">Loading session…</div>
  if (!user) return <Navigate to="/login" replace />
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  if (!admin && user.role === 'admin') return <Navigate to="/admin" replace />
  return children
}

export default function App() {
  return <Routes><Route element={<Layout />}>
    <Route path="/" element={<Home />} />
    <Route path="/about" element={<About />} />
    <Route path="/login" element={<Auth mode="login" />} />
    <Route path="/register" element={<Auth mode="register" />} />
    <Route path="/tools/:id" element={<ToolDetails />} />
    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/saved" element={<ProtectedRoute><SavedTools /></ProtectedRoute>} />
    <Route path="/submit" element={<ProtectedRoute><SubmitTool /></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route></Routes>
}
