import { useState } from 'react'
import { useStore } from '../lib/store'
import { money, today, uid } from '../lib/calc'
import { Card, Field, Num } from '../ui'
import type { Expense } from '../types'

export default function Expenses() {
  const { data, update } = useStore()
  const [concept, setConcept] = useState('')
  const [amount, setAmount] = useState(0)
  const [category, setCategory] = useState<Expense['category']>('filamento')
  const [date, setDate] = useState(today())

  const list = [...data.expenses].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      <Card title="Nuevo gasto">
        <p className="muted">Compras reales: rollos de filamento, repuestos, etc. Sirven para ver el flujo de caja del mes.</p>
        <Field label="Concepto">
          <input value={concept} onChange={(e) => setConcept(e.target.value)} placeholder="Ej: 4 rollos PLA" />
        </Field>
        <div className="row3">
          <Field label="Monto"><Num value={amount} onChange={setAmount} suffix="$" /></Field>
          <Field label="Tipo">
            <select value={category} onChange={(e) => setCategory(e.target.value as Expense['category'])}>
              <option>filamento</option><option>repuestos</option><option>otros</option>
            </select>
          </Field>
          <Field label="Fecha"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <button
          className="primary"
          disabled={amount <= 0}
          onClick={() => {
            update((d) => ({ ...d, expenses: [{ id: uid(), date, concept: concept || category, category, amount }, ...d.expenses] }))
            setConcept(''); setAmount(0)
          }}
        >
          Agregar gasto
        </button>
      </Card>
      {list.map((e) => (
        <section className="card expense" key={e.id}>
          <div><b>{e.concept}</b><div className="muted">{e.date} · {e.category}</div></div>
          <div className="right">
            <b>{money(e.amount)}</b>
            <button className="link danger" onClick={() => update((d) => ({ ...d, expenses: d.expenses.filter((x) => x.id !== e.id) }))}>Borrar</button>
          </div>
        </section>
      ))}
    </>
  )
}
