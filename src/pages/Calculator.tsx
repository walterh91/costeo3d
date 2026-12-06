import { useState } from 'react'
import { useStore } from '../lib/store'
import { energyPerHour, money, quote, today, uid, wearPerHour } from '../lib/calc'
import { Card, Field, Num } from '../ui'

export default function Calculator({ onSaved }: { onSaved: () => void }) {
  const { data, update } = useStore()
  const { settings, printers, pieces } = data

  const [pieceId, setPieceId] = useState('')
  const [name, setName] = useState('')
  const [grams, setGrams] = useState(0)
  const [hours, setHours] = useState(0)
  const [qty, setQty] = useState(1)
  const [printerId, setPrinterId] = useState(printers[0]?.id ?? '')
  const [client, setClient] = useState('')
  const [charged, setCharged] = useState<number | null>(null)

  const printer = printers.find((p) => p.id === printerId) ?? printers[0]
  if (!printer) return <Card>Cargá una impresora en Ajustes.</Card>

  const q = quote({ grams, hours, qty }, printer, settings)
  const price = charged ?? q.rounded
  const profit = price - q.cost
  const realMargin = price > 0 ? (profit / price) * 100 : 0

  function pick(id: string) {
    setPieceId(id)
    setCharged(null)
    const p = pieces.find((x) => x.id === id)
    if (p) {
      setName(p.name)
      setGrams(p.grams)
      setHours(p.hours)
      setPrinterId(p.printerId)
    }
  }

  const known = pieces.some((p) => p.name.trim().toLowerCase() === name.trim().toLowerCase())
  const canSavePiece = name.trim() !== '' && grams > 0 && hours > 0
  const [saved, setSaved] = useState(false)

  function pieceEntry() {
    return { id: uid(), name: name.trim(), grams, hours, printerId: printer.id }
  }

  function savePiece() {
    update((d) => ({ ...d, pieces: [pieceEntry(), ...d.pieces] }))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const [logged, setLogged] = useState(false)
  function logQuote() {
    update((d) => ({
      ...d,
      quotes: [
        { id: uid(), date: today(), pieceName: name.trim() || 'Pieza sin nombre', grams, hours, qty, printerName: printer.name, cost: q.cost, price },
        ...(d.quotes ?? []),
      ],
    }))
    setLogged(true)
    setTimeout(() => setLogged(false), 2000)
  }

  function save() {
    update((d) => ({
      ...d,
      pieces: canSavePiece && !known ? [pieceEntry(), ...d.pieces] : d.pieces,
      orders: [
        {
          id: uid(),
          date: today(),
          client,
          pieceName: name || 'Pieza sin nombre',
          qty,
          status: 'cotizado',
          cost: q.cost,
          suggested: q.rounded,
          charged: price,
        },
        ...d.orders,
      ],
    }))
    onSaved()
  }

  return (
    <>
      <Card title="Pieza">
        <Field label="Elegir del catálogo (o cargar a mano abajo)">
          <select value={pieceId} onChange={(e) => pick(e.target.value)}>
            <option value="">— Pieza nueva —</option>
            {pieces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.grams} g · {p.hours} h
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nombre">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Maceta" />
        </Field>
        <div className="row3">
          <Field label="Gramos">
            <Num value={grams} onChange={(n) => { setGrams(n); setCharged(null) }} suffix="g" />
          </Field>
          <Field label="Horas">
            <Num value={hours} onChange={(n) => { setHours(n); setCharged(null) }} suffix="h" />
          </Field>
          <Field label="Cantidad">
            <Num value={qty} onChange={(n) => { setQty(n); setCharged(null) }} suffix="u" />
          </Field>
        </div>
        <Field label="Impresora">
          <select value={printer.id} onChange={(e) => { setPrinterId(e.target.value); setCharged(null) }}>
            {printers.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
      </Card>

      <Card title="Costos">
        <table className="breakdown">
          <tbody>
            <tr><td>Filamento <small>({money(settings.filamentPerKg)}/kg)</small></td><td>{money(q.filament)}</td></tr>
            <tr><td>Energía <small>({money(energyPerHour(printer, settings))}/h)</small></td><td>{money(q.energy)}</td></tr>
            <tr><td>Desgaste <small>({money(wearPerHour(printer))}/h)</small></td><td>{money(q.wear)}</td></tr>
            <tr><td>Fallas <small>({settings.failurePct}%)</small></td><td>{money(q.failures)}</td></tr>
            <tr className="total"><td>Costo total</td><td>{money(q.cost)}</td></tr>
            <tr><td>Precio con {settings.marginPct}% de ganancia</td><td>{money(q.suggested)}</td></tr>
          </tbody>
        </table>
      </Card>

      <Card title="Precio a cobrar">
        <div className="bigprice">{money(price)}</div>
        <Field label="Ajustar precio" hint={`Sugerido redondeado: ${money(q.rounded)}`}>
          <Num value={price} onChange={(n) => setCharged(n)} suffix="$" />
        </Field>
        <p className={profit >= 0 ? 'good' : 'bad'}>
          Ganancia: <b>{money(profit)}</b> ({realMargin.toFixed(0)}% del precio)
        </p>
        <Field label="Cliente (opcional)">
          <input value={client} onChange={(e) => setClient(e.target.value)} />
        </Field>
        <button className="primary" disabled={grams <= 0 || hours <= 0} onClick={save}>
          Guardar como pedido
        </button>
        <button disabled={grams <= 0 || hours <= 0} onClick={logQuote}>
          {logged ? '¡Guardada en el historial!' : 'Guardar consulta en el historial'}
        </button>
        <p className="muted">
          {canSavePiece && !known
            ? 'Al guardar el pedido, la pieza también se agrega al catálogo.'
            : 'Poné un nombre para que la pieza quede en el catálogo.'}
        </p>
        {canSavePiece && (!known || saved) && (
          <button onClick={savePiece}>{saved ? '¡Guardada en el catálogo!' : 'Solo guardar la pieza (sin pedido)'}</button>
        )}
      </Card>
    </>
  )
}
