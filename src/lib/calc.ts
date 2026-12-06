import type { Printer, Settings } from '../types'

export interface Job {
  grams: number // por unidad
  hours: number // por unidad
  qty: number
}

export interface Quote {
  filament: number
  energy: number
  wear: number
  failures: number
  cost: number
  suggested: number
  rounded: number
}

export function energyPerHour(p: Printer, s: Settings) {
  return (p.watts / 1000) * s.kwhPrice
}

export function wearPerHour(p: Printer) {
  return (p.lifeHours > 0 ? p.price / p.lifeHours : 0) + p.maintPerHour
}

export function quote(job: Job, p: Printer, s: Settings): Quote {
  const q = Math.max(job.qty, 1)
  const filament = (job.grams / 1000) * s.filamentPerKg * q
  const energy = job.hours * energyPerHour(p, s) * q
  const wear = job.hours * wearPerHour(p) * q
  const base = filament + energy + wear
  const failures = base * (s.failurePct / 100)
  const cost = base + failures
  const suggested = cost * (1 + s.marginPct / 100)
  const step = s.roundTo > 0 ? s.roundTo : 1
  const rounded = Math.ceil(suggested / step - 1e-9) * step
  return { filament, energy, wear, failures, cost, suggested, rounded }
}

const ars = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})
export const money = (n: number) => ars.format(Math.round(n))

export const today = () => new Date().toISOString().slice(0, 10)
export const monthOf = (d: string) => d.slice(0, 7)
export const uid = () => Math.random().toString(36).slice(2, 10)
