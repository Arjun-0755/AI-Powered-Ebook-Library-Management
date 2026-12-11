import { Routes, Route, Navigate, Link } from 'react-router-dom'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Profile from './pages/Profile.jsx'

function isAuthed() {
  return !!localStorage.getItem('token')
}

function ProtectedRoute({ children }) {
  if (!isAuthed()) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <nav className="flex items-center gap-4 p-4 border-b border-slate-800">
        <Link to="/" className="font-semibold">Home</Link>
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/profile">Profile</Link>
        {!isAuthed() ? (
          <Link to="/login" className="ml-auto">Login</Link>
        ) : (
          <button
            className="ml-auto text-sm bg-slate-800 px-3 py-1.5 rounded"
            onClick={() => { localStorage.removeItem('token'); location.href = '/' }}
          >Logout</button>
        )}
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      </Routes>
    </div>
  )
}

