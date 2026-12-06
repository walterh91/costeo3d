import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Card, Field } from '../ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError('Email o contraseña incorrectos.')
    setBusy(false)
  }

  return (
    <div className="app">
      <header><h1>Costeo 3D</h1></header>
      <main>
        <form onSubmit={submit}>
          <Card title="Ingresar">
            <Field label="Email"><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
            <Field label="Contraseña"><input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
            {error && <p className="bad">{error}</p>}
            <button className="primary" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
          </Card>
        </form>
      </main>
    </div>
  )
}
