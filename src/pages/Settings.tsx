import { useRef } from 'react'
import { useStore } from '../lib/store'
import { energyPerHour, money, wearPerHour } from '../lib/calc'
import { Card, Field, Num } from '../ui'
import type { AppData, Printer, Settings as S } from '../types'

export default function Settings() {
  const { data, update, replace, session } = useStore()
  const file = useRef<HTMLInputElement>(null)
  const set = (c: Partial<S>) => update((d) => ({ ...d, settings: { ...d.settings, ...c } }))
  const setPrinter = (id: string, c: Partial<Printer>) =>
    update((d) => ({ ...d, printers: d.printers.map((p) => (p.id === id ? { ...p, ...c } : p)) }))

  function exportJson() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }))
    a.download = `costeo3d-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  async function importJson(f: File) {
    try {
      const d = JSON.parse(await f.text()) as AppData
      if (!d.settings || !d.printers || !d.pieces) throw new Error()
      if (confirm('Esto reemplaza todos los datos actuales. ¿Seguro?')) replace(d)
    } catch {
      alert('El archivo no es un respaldo válido.')
    }
  }

  const s = data.settings
  return (
    <>
      <Card title="Precios (los que más vas a actualizar)">
        <div className="row2">
          <Field label="Filamento por kg"><Num lazy value={s.filamentPerKg} onChange={(n) => set({ filamentPerKg: n })} suffix="$" /></Field>
          <Field label="Luz por kWh" hint="Mirá tu factura: total ÷ kWh"><Num lazy value={s.kwhPrice} onChange={(n) => set({ kwhPrice: n })} suffix="$" /></Field>
          <Field label="Fallas"><Num lazy value={s.failurePct} onChange={(n) => set({ failurePct: n })} suffix="%" /></Field>
          <Field label="Ganancia sobre el costo"><Num lazy value={s.marginPct} onChange={(n) => set({ marginPct: n })} suffix="%" /></Field>
          <Field label="Redondear precio a" hint="Hacia arriba"><Num lazy value={s.roundTo} onChange={(n) => set({ roundTo: n })} suffix="$" /></Field>
        </div>
      </Card>

      {data.printers.map((p) => (
        <Card key={p.id} title={p.name}>
          <p className="muted">
            Energía: <b>{money(energyPerHour(p, s))}/h</b> · Desgaste: <b>{money(wearPerHour(p))}/h</b>
          </p>
          <div className="row2">
            <Field label="Consumo promedio" hint="Bambu: A1 ≈ 95 W (PLA), A1 mini ≈ 57–80 W"><Num lazy value={p.watts} onChange={(n) => setPrinter(p.id, { watts: n })} suffix="W" /></Field>
            <Field label="Precio de compra" hint="Ponelo con lo que te costó"><Num lazy value={p.price} onChange={(n) => setPrinter(p.id, { price: n })} suffix="$" /></Field>
            <Field label="Vida útil estimada" hint="Bambu no publica un dato oficial"><Num lazy value={p.lifeHours} onChange={(n) => setPrinter(p.id, { lifeHours: n })} suffix="h" /></Field>
            <Field label="Repuestos por hora" hint="Correas, tubo PTFE, boquillas"><Num lazy value={p.maintPerHour} onChange={(n) => setPrinter(p.id, { maintPerHour: n })} suffix="$/h" /></Field>
          </div>
        </Card>
      ))}

      <Card title="Sesión">
        <p className="muted">
          Conectado como <b>{session.user.email}</b><br />
          En este dispositivo: {data.orders.length} pedidos · {data.pieces.length} piezas · {(data.quotes ?? []).length} consultas
        </p>
        <p className="muted">Versión {__BUILD__}</p>
        <button onClick={() => location.reload()}>Recargar y sincronizar</button>
      </Card>

      <Card title="Respaldo">
        <p className="muted">Los datos se guardan en este dispositivo. Descargá un respaldo de vez en cuando; sirve también para pasarlos de la compu al celular.</p>
        <div className="toolbar">
          <button className="primary" onClick={exportJson}>Descargar respaldo</button>
          <button onClick={() => file.current?.click()}>Restaurar</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        </div>
      </Card>
    </>
  )
}
