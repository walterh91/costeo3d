import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { AppData } from '../types'
import { uid } from './calc'
import { supabase } from './supabase'

const CACHE = 'costeo3d.cache.v2'

export function initial(): AppData {
  return {
    settings: { filamentPerKg: 30000, kwhPrice: 300, failurePct: 5, marginPct: 70, roundTo: 100 },
    printers: [
      // Consumo: promedio imprimiendo PLA según Bambu Lab. Precio y vida útil: editar con datos reales.
      { id: uid(), name: 'Bambu Lab A1', watts: 95, price: 600000, lifeHours: 5000, maintPerHour: 15 },
      { id: uid(), name: 'Bambu Lab A1 mini', watts: 60, price: 400000, lifeHours: 5000, maintPerHour: 10 },
    ],
    pieces: [],
    orders: [],
    expenses: [],
    quotes: [],
  }
}

// ---- Conversión entre AppData y filas (kind, id, data) de la tabla `items` ----
type Row = { kind: string; id: string; data: unknown }
const KINDS = { pieces: 'piece', orders: 'order', expenses: 'expense', quotes: 'quote', printers: 'printer' } as const
type ListKey = keyof typeof KINDS

function toRows(d: AppData): Map<string, Row> {
  const m = new Map<string, Row>()
  m.set('settings:main', { kind: 'settings', id: 'main', data: d.settings })
  for (const k of Object.keys(KINDS) as ListKey[])
    for (const it of (d[k] ?? []) as { id: string }[]) m.set(`${KINDS[k]}:${it.id}`, { kind: KINDS[k], id: it.id, data: it })
  return m
}

function fromRows(rows: Row[]): AppData {
  const d: AppData = { ...initial(), printers: [], pieces: [], orders: [], expenses: [], quotes: [] }
  for (const r of rows) {
    if (r.kind === 'settings') d.settings = { ...d.settings, ...(r.data as object) }
    else {
      const key = (Object.keys(KINDS) as ListKey[]).find((k) => KINDS[k] === r.kind)
      if (key) (d[key] as unknown[]).push(r.data)
    }
  }
  // Más nuevos primero (los ids no tienen orden, usamos la fecha cuando existe)
  const byDate = (a: { date?: string }, b: { date?: string }) => (b.date ?? '').localeCompare(a.date ?? '')
  d.orders.sort(byDate); d.expenses.sort(byDate); d.quotes!.sort(byDate)
  return d
}

function loadCache(): AppData {
  try {
    const raw = localStorage.getItem(CACHE)
    if (raw) return JSON.parse(raw) as AppData
  } catch { /* ignorar */ }
  return initial()
}

type Status = 'loading' | 'ready' | 'error'
interface Ctx {
  data: AppData
  update: (fn: (d: AppData) => AppData) => void
  replace: (d: AppData) => void
  status: Status
  syncError: string | null
  session: Session
}
const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ session, children }: { session: Session; children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadCache)
  const [status, setStatus] = useState<Status>('loading')
  const [syncError, setSyncError] = useState<string | null>(null)
  const ref = useRef(data)
  const userId = session.user.id

  const apply = useCallback((d: AppData) => {
    ref.current = d
    setData(d)
    localStorage.setItem(CACHE, JSON.stringify(d))
  }, [])

  const push = useCallback(async (prev: AppData, next: AppData) => {
    const a = toRows(prev), b = toRows(next)
    const upserts: object[] = []
    for (const [k, r] of b)
      if (JSON.stringify(a.get(k)?.data) !== JSON.stringify(r.data))
        upserts.push({ user_id: userId, kind: r.kind, id: r.id, data: r.data, updated_at: new Date().toISOString() })
    const removed = [...a.entries()].filter(([k]) => !b.has(k)).map(([, r]) => r)
    try {
      if (upserts.length) {
        const { error } = await supabase.from('items').upsert(upserts)
        if (error) throw error
      }
      for (const r of removed) {
        const { error } = await supabase.from('items').delete().match({ user_id: userId, kind: r.kind, id: r.id })
        if (error) throw error
      }
      setSyncError(null)
    } catch (e) {
      setSyncError((e as Error).message ?? 'Error de sincronización')
    }
  }, [userId])

  const refetch = useCallback(async () => {
    const { data: rows, error } = await supabase.from('items').select('kind,id,data')
    if (error) { setSyncError(error.message); setStatus((s) => (s === 'loading' ? 'error' : s)); return }
    if (rows.length === 0) {
      // Primera vez: subimos lo que haya en este dispositivo (o los valores iniciales)
      const seed = ref.current
      apply(seed)
      await push({ ...seed, settings: undefined as never, printers: [], pieces: [], orders: [], expenses: [], quotes: [] }, seed)
    } else {
      apply(fromRows(rows as Row[]))
    }
    setSyncError(null)
    setStatus('ready')
  }, [apply, push])

  useEffect(() => {
    refetch()
    const ch = supabase
      .channel('items-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, () => refetch())
      .subscribe()
    const onVisible = () => document.visibilityState === 'visible' && refetch()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', refetch)
    return () => {
      supabase.removeChannel(ch)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refetch)
    }
  }, [refetch])

  const update = useCallback((fn: (d: AppData) => AppData) => {
    const prev = ref.current
    const next = fn(prev)
    apply(next)
    push(prev, next)
  }, [apply, push])

  const replace = useCallback((d: AppData) => update(() => d), [update])

  return <StoreCtx.Provider value={{ data, update, replace, status, syncError, session }}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('StoreProvider faltante')
  return c
}
