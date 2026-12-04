import { useSyncExternalStore } from "react"

export interface TodaySaleRow {
  id: string
  time: string
  itemsSummary: string
  paymentMethod: string
  total: number
  branchId?: string
}

export const INITIAL_TODAY_SALES: TodaySaleRow[] = [
  {
    id: "VTA-84910",
    time: "17:05 hs",
    itemsSummary: "2x Funda MagSafe iPhone 14, 1x Vidrio Templado 9D",
    paymentMethod: "Efectivo",
    total: 32850,
    branchId: "suc-yofre",
  },
  {
    id: "VTA-84892",
    time: "16:12 hs",
    itemsSummary: "1x Auriculares Bluetooth JBL Tune 510BT",
    paymentMethod: "Pago Mixto",
    total: 52000,
    branchId: "suc-altacba",
  },
  {
    id: "VTA-84875",
    time: "15:00 hs",
    itemsSummary: "1x Samsung Galaxy A54 256GB + Cargador 25W",
    paymentMethod: "Tarjeta",
    total: 685000,
    branchId: "suc-yofre",
  },
  {
    id: "VTA-84860",
    time: "13:45 hs",
    itemsSummary: "1x Módulo Display iPhone 13 Pro OLED",
    paymentMethod: "Transferencia",
    total: 125000,
    branchId: "suc-altacba",
  },
  {
    id: "VTA-84841",
    time: "12:20 hs",
    itemsSummary: "1x Cargador Rápido Samsung 25W + Cable USB-C",
    paymentMethod: "Efectivo",
    total: 28000,
    branchId: "suc-yofre",
  },
  {
    id: "VTA-84819",
    time: "11:10 hs",
    itemsSummary: "1x Motorola Moto G84 5G",
    paymentMethod: "Transferencia",
    total: 295650,
    branchId: "suc-altacba",
  },
  {
    id: "VTA-84802",
    time: "09:50 hs",
    itemsSummary: "2x Cargador Rápido Samsung 25W USB-C",
    paymentMethod: "Efectivo",
    total: 22000,
    branchId: "suc-yofre",
  },
]

interface TodaySalesSnapshot {
  sales: TodaySaleRow[]
  total: number
}

const computeTotal = (rows: TodaySaleRow[]) =>
  rows.reduce((acc, row) => acc + row.total, 0)

let snapshot: TodaySalesSnapshot = {
  sales: INITIAL_TODAY_SALES,
  total: computeTotal(INITIAL_TODAY_SALES),
}

const listeners = new Set<() => void>()

const emitChange = () => {
  listeners.forEach((listener) => listener())
}

export function subscribeTodaySales(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getTodaySalesSnapshot(): TodaySalesSnapshot {
  return snapshot
}

export function addTodaySale(sale: TodaySaleRow) {
  const nextSales = [sale, ...snapshot.sales.filter((s) => s.id !== sale.id)]
  snapshot = {
    sales: nextSales,
    total: computeTotal(nextSales),
  }
  emitChange()
}

export function removeTodaySale(saleId: string) {
  const nextSales = snapshot.sales.filter((s) => s.id !== saleId)
  if (nextSales.length === snapshot.sales.length) return
  snapshot = {
    sales: nextSales,
    total: computeTotal(nextSales),
  }
  emitChange()
}

/**
 * Hook reactivo compartido entre "Panel General" y "Dashboard" (filtro Hoy)
 * para mantener exactamente el mismo total de ventas en modo local/demo.
 * TODO(API): Reemplazar por consulta a GET /api/dashboard y GET /api/sales cuando el backend esté activo.
 */
export function useTodaySales() {
  const state = useSyncExternalStore(
    subscribeTodaySales,
    getTodaySalesSnapshot,
    getTodaySalesSnapshot,
  )

  return {
    todaySales: state.sales,
    todaySalesTotal: state.total,
    addTodaySale,
  }
}
