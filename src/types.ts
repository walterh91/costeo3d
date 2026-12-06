export interface Settings {
  filamentPerKg: number // $ por kg de filamento
  kwhPrice: number // $ por kWh
  failurePct: number // % de fallas sobre el costo
  marginPct: number // % de ganancia sobre el costo total
  roundTo: number // redondeo del precio sugerido (hacia arriba)
}

export interface Printer {
  id: string
  name: string
  watts: number // consumo promedio imprimiendo
  price: number // precio de compra en $
  lifeHours: number // vida útil estimada en horas
  maintPerHour: number // repuestos/mantenimiento por hora en $
}

export interface Piece {
  id: string
  name: string
  grams: number
  hours: number
  printerId: string
}

export type OrderStatus = 'cotizado' | 'en curso' | 'entregado' | 'cobrado' | 'cancelado'

export interface Order {
  id: string
  date: string // YYYY-MM-DD
  client: string
  pieceName: string
  qty: number
  status: OrderStatus
  cost: number // costo total calculado al momento (snapshot)
  suggested: number // precio sugerido al momento
  charged: number // precio realmente cobrado / a cobrar
}

export interface QuoteLog {
  id: string
  date: string
  pieceName: string
  grams: number
  hours: number
  qty: number
  printerName: string
  cost: number
  price: number
}

export interface Expense {
  id: string
  date: string
  concept: string
  category: 'filamento' | 'repuestos' | 'otros'
  amount: number
}

export interface AppData {
  settings: Settings
  printers: Printer[]
  pieces: Piece[]
  orders: Order[]
  expenses: Expense[]
  quotes?: QuoteLog[]
}
