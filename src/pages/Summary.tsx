import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { money, monthOf, today } from '../lib/calc'
import { Card } from '../ui'

export default function Summary() {
  const { data } = useStore()
  const [month, setMonth] = useState(monthOf(today()))

  const stats = (m: string) => {
    const paid = data.orders.filter((o) => o.status === 'cobrado' && monthOf(o.date) === m)
    const pending = data.orders.filter((o) => o.status !== 'cobrado' && o.status !== 'cotizado' && o.status !== 'cancelado' && monthOf(o.date) === m)
    const income = paid.reduce((s, o) => s + o.charged, 0)
    const cost = paid.reduce((s, o) => s + o.cost, 0)
    const spent = data.expenses.filter((e) => monthOf(e.date) === m).reduce((s, e) => s + e.amount, 0)
    return {
      count: paid.length,
      income,
      cost,
      margin: income - cost,
      spent,
      cash: income - spent,
      pending: pending.reduce((s, o) => s + o.charged, 0),
    }
  }

  const s = stats(month)
  const inMonth = data.orders.filter((o) => monthOf(o.date) === month)
  const won = inMonth.filter((o) => ['en curso', 'entregado', 'cobrado'].includes(o.status)).length
  const lost = inMonth.filter((o) => o.status === 'cancelado').length
  const open = inMonth.length - won - lost
  const conversion = inMonth.length > 0 ? (won / inMonth.length) * 100 : 0
  const history = useMemo(() => {
    const out: { m: string; margin: number }[] = []
    const d = new Date()
    for (let i = 5; i >= 0; i--) {
      const x = new Date(d.getFullYear(), d.getMonth() - i, 1)
      const m = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`
      out.push({ m, margin: stats(m).margin })
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])
  const max = Math.max(1, ...history.map((h) => Math.abs(h.margin)))

  return (
    <>
      <Card>
        <label className="field">
          <span>Mes</span>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </label>
      </Card>
      <Card title="Ganancia por pedidos">
        <p className="muted">Pedidos marcados como "cobrado" en el mes: lo cobrado menos el costo calculado.</p>
        <div className="kpis">
          <div><small>Cobrado ({s.count} pedidos)</small><b>{money(s.income)}</b></div>
          <div><small>Costo calculado</small><b>{money(s.cost)}</b></div>
          <div className="hero"><small>Ganancia</small><b className={s.margin >= 0 ? 'good' : 'bad'}>{money(s.margin)}</b></div>
        </div>
        <p className="muted">Por cobrar (en curso o entregado): {money(s.pending)}</p>
      </Card>
      <Card title="Conversión de presupuestos">
        <p className="muted">De los presupuestos del mes, cuántos se concretaron (en curso, entregado o cobrado).</p>
        <div className="kpis">
          <div className="hero"><small>Conversión</small><b>{inMonth.length ? `${conversion.toFixed(0)}%` : '—'}</b></div>
          <div><small>Presupuestos</small><b>{inMonth.length}</b></div>
          <div><small>Concretados</small><b>{won}</b></div>
          <div><small>Cancelados</small><b>{lost}</b></div>
          <div><small>Sin definir</small><b>{open}</b></div>
        </div>
      </Card>
      <Card title="Flujo de caja">
        <p className="muted">Lo cobrado menos lo que realmente gastaste (compras de filamento, repuestos, etc.).</p>
        <div className="kpis">
          <div><small>Gastos del mes</small><b>{money(s.spent)}</b></div>
          <div className="hero"><small>Cobrado − gastos</small><b className={s.cash >= 0 ? 'good' : 'bad'}>{money(s.cash)}</b></div>
        </div>
      </Card>
      <Card title="Últimos 6 meses (ganancia por pedidos)">
        <div className="bars">
          {history.map((h) => (
            <div key={h.m} className="bar">
              <div className="barfill" style={{ height: `${(Math.abs(h.margin) / max) * 100}%` }} data-neg={h.margin < 0} />
              <small>{h.m.slice(5)}</small>
              <small>{money(h.margin)}</small>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
