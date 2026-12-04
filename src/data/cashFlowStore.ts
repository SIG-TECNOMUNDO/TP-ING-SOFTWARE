import { useSyncExternalStore } from "react"

export type MovementType = "INCOME" | "EXPENSE"

export interface CashMovement {
  id: string
  date: string // YYYY-MM-DDTHH:mm:ss or ISO
  concept: string
  paymentMethod: string
  user: string
  branch?: string
  amount: number
  type: MovementType
  /** Origen opcional para trazabilidad y analíticas (SAT, SALE, VOID, MANUAL). */
  source?: "SAT" | "SALE" | "VOID" | "MANUAL"
}

const CASH_STORAGE_KEY = "sig_tecnomundo_cash_movements_v1"

const getIsoDate = (daysAgo: number, timeStr: string) => {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}T${timeStr}`
}

const INITIAL_MOVEMENTS: CashMovement[] = [
  {
    id: "MOV-001",
    date: getIsoDate(0, "09:30:00"),
    concept: "Venta de mostrador #000245 - Samsung Galaxy A54",
    paymentMethod: "Efectivo",
    user: "Ventas Yofre",
    branch: "Yofre Norte",
    amount: 185000,
    type: "INCOME",
    source: "SALE",
  },
  {
    id: "MOV-002",
    date: getIsoDate(0, "10:15:00"),
    concept: "Cobro OT #10452 - Cambio Módulo OLED iPhone 13 Pro",
    paymentMethod: "Tarjeta",
    user: "Técnico Alta Cba",
    branch: "Alta Córdoba",
    amount: 125000,
    type: "INCOME",
    source: "SAT",
  },
  {
    id: "MOV-003",
    date: getIsoDate(0, "11:20:00"),
    concept: "Compra de insumos de librería y rollos térmicos",
    paymentMethod: "Efectivo",
    user: "Ventas Yofre",
    branch: "Yofre Norte",
    amount: 12400,
    type: "EXPENSE",
    source: "MANUAL",
  },
  {
    id: "MOV-004",
    date: getIsoDate(0, "12:45:00"),
    concept: "Venta de mostrador #000246 - Auriculares JBL + Funda MagSafe",
    paymentMethod: "Transferencia",
    user: "Ventas Alta Cba",
    branch: "Alta Córdoba",
    amount: 60000,
    type: "INCOME",
    source: "SALE",
  },
  {
    id: "MOV-005",
    date: getIsoDate(0, "14:10:00"),
    concept: "Cobro OT #10448 - Reparación pin de carga Motorola G22",
    paymentMethod: "Efectivo",
    user: "Técnico Yofre",
    branch: "Yofre Norte",
    amount: 38500,
    type: "INCOME",
    source: "SAT",
  },
  {
    id: "MOV-006",
    date: getIsoDate(1, "16:20:00"),
    concept: "Envío cadetería de repuestos entre sucursales",
    paymentMethod: "Efectivo",
    user: "Ventas Yofre",
    branch: "Yofre Norte",
    amount: 8000,
    type: "EXPENSE",
    source: "MANUAL",
  },
  {
    id: "MOV-007",
    date: getIsoDate(1, "17:15:00"),
    concept: "Cobro OT #10442 - Reemplazo de Batería Original iPhone 11",
    paymentMethod: "Efectivo",
    user: "Técnico Alta Cba",
    branch: "Alta Córdoba",
    amount: 45000,
    type: "INCOME",
    source: "SAT",
  },
  {
    id: "MOV-008",
    date: getIsoDate(2, "18:00:00"),
    concept: "Venta de mostrador #000240 - Cargador Samsung 25W Tipo C",
    paymentMethod: "Tarjeta",
    user: "Ventas Yofre",
    branch: "Yofre Norte",
    amount: 22000,
    type: "INCOME",
    source: "SALE",
  },
]

function loadInitialCashMovements(): CashMovement[] {
  try {
    const saved = localStorage.getItem(CASH_STORAGE_KEY)
    if (saved) return JSON.parse(saved) as CashMovement[]
  } catch {
    // ignore storage errors
  }
  return INITIAL_MOVEMENTS
}

let movementsState: CashMovement[] = loadInitialCashMovements()
const listeners = new Set<() => void>()

function persist(next: CashMovement[]) {
  movementsState = next
  try {
    localStorage.setItem(CASH_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return movementsState
}

/**
 * Registra un ingreso o egreso en Caja compartido (SAT, Ventas, Anulaciones o Manual).
 * TODO(API): Conectar con POST /api/cash-flow
 */
export function addCashMovement(
  entry: Omit<CashMovement, "id" | "date"> & { id?: string; date?: string },
): CashMovement {
  const now = new Date()
  const localIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`
  const created: CashMovement = {
    id:
      entry.id ??
      `MOV-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 9)}`,
    date: entry.date ?? localIso,
    concept: entry.concept,
    paymentMethod: entry.paymentMethod,
    user: entry.user,
    branch: entry.branch ?? "Yofre Norte",
    amount: Math.max(0, Math.round(entry.amount)),
    type: entry.type,
    source: entry.source ?? "MANUAL",
  }
  persist([created, ...movementsState])
  return created
}

/**
 * Hook reactivo compartido de Caja.
 * TODO(API): Conectar con GET /api/cash-flow
 */
export function useCashFlowStore() {
  const movements = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return {
    movements,
    addCashMovement,
  }
}
