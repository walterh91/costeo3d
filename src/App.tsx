import { useState } from 'react'
import Calculator from './pages/Calculator'
import Pieces from './pages/Pieces'
import Orders from './pages/Orders'
import Expenses from './pages/Expenses'
import Summary from './pages/Summary'
import Settings from './pages/Settings'
import { useStore } from './lib/store'
import { supabase } from './lib/supabase'

const TABS = [
  ['calc', 'Calcular'],
  ['orders', 'Pedidos'],
  ['summary', 'Resumen'],
  ['pieces', 'Piezas'],
  ['expenses', 'Gastos'],
  ['settings', 'Ajustes'],
] as const
type Tab = (typeof TABS)[number][0]

export default function App() {
  const [tab, setTab] = useState<Tab>('calc')
  const { status, syncError } = useStore()
  if (status === 'loading') return <p style={{ padding: 20 }}>Sincronizando…</p>
  return (
    <div className="app">
      <header>
        <h1>Costeo 3D</h1>
        <button className="logout" onClick={() => supabase.auth.signOut()}>Salir</button>
      </header>
      {syncError && <div className="syncerr">Sin sincronizar: {syncError}</div>}
      <main>
        {tab === 'calc' && <Calculator onSaved={() => setTab('orders')} />}
        {tab === 'orders' && <Orders />}
        {tab === 'summary' && <Summary />}
        {tab === 'pieces' && <Pieces />}
        {tab === 'expenses' && <Expenses />}
        {tab === 'settings' && <Settings />}
      </main>
      <nav>
        {TABS.map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
    </div>
  )
}
