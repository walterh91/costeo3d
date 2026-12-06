import { useState } from 'react'
import { useStore } from '../lib/store'
import { money } from '../lib/calc'
import { Card, Num } from '../ui'
import type { Order, OrderStatus } from '../types'

const STATUSES: OrderStatus[] = ['cotizado', 'en curso', 'entregado', 'cobrado', 'cancelado']

export default function Orders() {
  const { data, update } = useStore()
  const patch = (id: string, c: Partial<Order>) =>
    update((d) => ({ ...d, orders: d.orders.map((o) => (o.id === id ? { ...o, ...c } : o)) }))

  const [view, setView] = useState<'orders' | 'quotes'>('orders')
  const [showCancelled, setShowCancelled] = useState(false)
  const cancelled = data.orders.filter((o) => o.status === 'cancelado').length
  const visible = data.orders.filter((o) => showCancelled || o.status !== 'cancelado')
  const quotes = data.quotes ?? []

  const tabs = (
    <div className="toolbar">
      <button className={view === 'orders' ? 'primary' : ''} onClick={() => setView('orders')}>Pedidos ({data.orders.length - cancelled})</button>
      <button className={view === 'quotes' ? 'primary' : ''} onClick={() => setView('quotes')}>Consultas ({quotes.length})</button>
    </div>
  )

  if (view === 'quotes')
    return (
      <>
        {tabs}
        {quotes.length === 0 && <Card>Todavía no hay consultas. En la calculadora tocá "Guardar consulta en el historial".</Card>}
        {quotes.map((c) => (
          <section className="card expense" key={c.id}>
            <div>
              <b>{c.pieceName}</b> × {c.qty}
              <div className="muted">{c.date} · {c.grams} g · {c.hours} h · {c.printerName.replace('Bambu Lab ', '')}</div>
              <div className="muted">Costo {money(c.cost)}</div>
            </div>
            <div className="right">
              <b>{money(c.price)}</b>
              <button className="link danger" onClick={() => update((d) => ({ ...d, quotes: (d.quotes ?? []).filter((x) => x.id !== c.id) }))}>Borrar</button>
            </div>
          </section>
        ))}
      </>
    )

  if (data.orders.length === 0)
    return (
      <>
        {tabs}
        <Card>Todavía no hay pedidos. Cotizá una pieza en la calculadora y guardala como pedido.</Card>
      </>
    )

  return (
    <>
      {tabs}
      {cancelled > 0 && (
        <button className="link" onClick={() => setShowCancelled(!showCancelled)}>
          {showCancelled ? 'Ocultar' : 'Mostrar'} cancelados ({cancelled})
        </button>
      )}
      {visible.map((o) => {
        const profit = o.charged - o.cost
        return (
          <section className={`card order st-${o.status.replace(' ', '')}`} key={o.id}>
            <div className="orderhead">
              <div>
                <b>{o.pieceName}</b> × {o.qty}
                <div className="muted">{o.date}{o.client ? ` · ${o.client}` : ''}</div>
              </div>
              <select value={o.status} onChange={(e) => patch(o.id, { status: e.target.value as OrderStatus })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="row3 money">
              <div><small>Costo</small><b>{money(o.cost)}</b></div>
              <div><small>Precio</small><Num lazy value={o.charged} onChange={(n) => patch(o.id, { charged: n })} suffix="$" /></div>
              <div><small>Ganancia</small><b className={profit >= 0 ? 'good' : 'bad'}>{money(profit)}</b></div>
            </div>
            <button
              className="link danger"
              onClick={() => confirm('¿Borrar este pedido?') && update((d) => ({ ...d, orders: d.orders.filter((x) => x.id !== o.id) }))}
            >
              Borrar
            </button>
          </section>
        )
      })}
    </>
  )
}
