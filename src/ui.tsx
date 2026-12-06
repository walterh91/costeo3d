import { useEffect, useState, type ReactNode } from 'react'

export function Num({
  value,
  onChange,
  suffix,
  step = 'any',
  lazy = false,
}: {
  value: number
  onChange: (n: number) => void
  suffix?: string
  step?: string
  lazy?: boolean // true: aplica el valor al salir del campo o con Enter
}) {
  const [txt, setTxt] = useState(String(value))
  useEffect(() => {
    if (Number(txt.replace(',', '.')) !== value) setTxt(String(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <span className="num">
      <input
        inputMode="decimal"
        step={step}
        value={txt}
        onChange={(e) => {
          setTxt(e.target.value)
          if (!lazy) {
            const n = Number(e.target.value.replace(',', '.'))
            onChange(Number.isFinite(n) ? n : 0)
          }
        }}
        onBlur={() => {
          if (!lazy) return
          const n = Number(txt.replace(',', '.'))
          const v = Number.isFinite(n) ? n : 0
          if (v !== value) onChange(v)
          else setTxt(String(value))
        }}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        onFocus={(e) => e.target.select()}
      />
      {suffix && <em>{suffix}</em>}
    </span>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  )
}
