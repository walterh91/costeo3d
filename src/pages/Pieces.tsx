import { useState } from 'react'
import { useStore } from '../lib/store'
import { money, quote, uid } from '../lib/calc'
import { Card, Num } from '../ui'

export default function Pieces() {
  const { data, update } = useStore()
  const [filter, setFilter] = useState('')
  const printerOf = (id: string) => data.printers.find((p) => p.id === id) ?? data.printers[0]

  const list = data.pieces.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()))

  const patch = (id: string, c: Partial<(typeof data.pieces)[number]>) =>
    update((d) => ({ ...d, pieces: d.pieces.map((p) => (p.id === id ? { ...p, ...c } : p)) }))

  return (
    <>
      <Card>
        <div className="toolbar">
          <input placeholder="Buscar pieza…" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <button
            className="primary"
            onClick={() =>
              update((d) => ({
                ...d,
                pieces: [{ id: uid(), name: 'Pieza nueva', grams: 0, hours: 0, printerId: d.printers[0].id }, ...d.pieces],
              }))
            }
          >
            + Nueva
          </button>
        </div>
        <p className="muted">{data.pieces.length} piezas. </p>
      </Card>
      {list.map((p) => {
        const pr = printerOf(p.printerId)
        const q = pr ? quote({ grams: p.grams, hours: p.hours, qty: 1 }, pr, data.settings) : null
        return (
          <section className="card piece" key={p.id}>
            <input className="title" value={p.name} onChange={(e) => patch(p.id, { name: e.target.value })} />
            <div className="row3">
              <Num lazy value={p.grams} onChange={(n) => patch(p.id, { grams: n })} suffix="g" />
              <Num lazy value={p.hours} onChange={(n) => patch(p.id, { hours: n })} suffix="h" />
              <select value={p.printerId} onChange={(e) => patch(p.id, { printerId: e.target.value })}>
                {data.printers.map((x) => (
                  <option key={x.id} value={x.id}>{x.name.replace('Bambu Lab ', '')}</option>
                ))}
              </select>
            </div>
            <div className="piecefoot">
              <span>Costo {q ? money(q.cost) : '-'} → <b>{q ? money(q.rounded) : '-'}</b></span>
              <button
                className="link danger"
                onClick={() => confirm(`¿Borrar "${p.name}"?`) && update((d) => ({ ...d, pieces: d.pieces.filter((x) => x.id !== p.id) }))}
              >
                Borrar
              </button>
            </div>
          </section>
        )
      })}
    </>
  )
}
