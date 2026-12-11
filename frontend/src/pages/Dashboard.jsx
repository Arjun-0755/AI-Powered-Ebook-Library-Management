import { useEffect, useState } from 'react'
import { api } from '../api/client.js'

export default function Dashboard() {
  const [health, setHealth] = useState('checking…')
  useEffect(() => {
    api.get('/health').then(() => setHealth('ok')).catch(()=> setHealth('unavailable'))
  }, [])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-slate-300 mt-2">Backend health: {health}</p>
    </div>
  )
}

