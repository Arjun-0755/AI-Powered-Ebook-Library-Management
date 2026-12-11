import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api/client.js'

export default function Login() {
  const [email, setEmail] = useState('demo@example.com')
  const [password, setPassword] = useState('demo123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function onSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await login({ email, password })
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-md mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Login</h1>
      <form onSubmit={onSubmit} className="grid gap-3">
        <input className="bg-slate-900 border border-slate-700 rounded p-2" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" />
        <input className="bg-slate-900 border border-slate-700 rounded p-2" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" />
        {error && <div className="text-red-400 text-sm">{error}</div>}
        <button disabled={loading} className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded p-2">{loading? 'Signing in…':'Sign In'}</button>
      </form>
    </div>
  )
}

