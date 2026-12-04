import { useSyncExternalStore } from "react"
import type { SaleRecord } from "../components/RegisterSaleModal"
import { addCashMovement } from "./cashFlowStore"
import {
  restoreStockForVoidedSale,
  type InventoryBranch,
} from "./inventoryStore"
import { addTodaySale, removeTodaySale } from "./todaySalesStore"

export interface ManagedSaleRecord extends SaleRecord {
  isoDate: string
  branch: InventoryBranch
  status: "Completada" | "Anulada"
  voidReason?: string
  voidedAt?: string
  voidedBy?: string
}

const SALES_STORAGE_KEY = "sig_tecnomundo_sales_history_v1"

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const normalizeBranch = (raw?: string): InventoryBranch => {
  if (raw && raw.toLowerCase().includes("alta")) return "Alta Córdoba"
  return "Yofre Norte"
}

const normalizePaymentMethod = (summary: string): string => {
  const lower = summary.toLowerCase()
  if (lower.includes("tarjeta")) return "Tarjeta"
  if (lower.includes("transferencia")) return "Transferencia"
  return "Efectivo"
}

const INITIAL_SALES: ManagedSaleRecord[] = [
  {
    id: "VTA-84910",
    date: "Hoy",
    isoDate: todayIso(),
    time: "16:20",
    seller: "Administrador",
    branch: "Yofre Norte",
    status: "Completada",
    items: [
      {
        id: "PRD-003",
        barcode: "7790002",
        name: "Funda Silicona MagSafe iPhone 14",
        price: 15000,
        stock: 14,
        minStock: 5,
        category: "Accesorios",
        quantity: 2,
      },
      {
        id: "PRD-005",
        barcode: "7790005",
        name: "Vidrio Templado 9D Full Glue",
        price: 6500,
        stock: 25,
        minStock: 10,
        category: "Accesorios",
        quantity: 1,
      },
    ],
    subtotal: 36500,
    discountAmount: 3650,
    total: 32850,
    paymentSummary: "Efectivo (10% OFF)",
  },
  {
    id: "VTA-84892",
    date: "Hoy",
    isoDate: todayIso(),
    time: "14:45",
    seller: "Vendedor Mostrador",
    branch: "Alta Córdoba",
    status: "Completada",
    items: [
      {
        id: "PRD-005",
        barcode: "7790003",
        name: "Auriculares Bluetooth JBL Tune 510BT",
        price: 52000,
        stock: 8,
        minStock: 4,
        category: "Audio",
        quantity: 1,
      },
    ],
    subtotal: 52000,
    discountAmount: 0,
    total: 52000,
    paymentSummary: "Mixto (Efectivo: $20.000 + Transferencia: $32.000)",
  },
]

function loadInitialSales(): ManagedSaleRecord[] {
  try {
    const saved = localStorage.getItem(SALES_STORAGE_KEY)
    if (saved) return JSON.parse(saved) as ManagedSaleRecord[]
  } catch {
    // ignore storage errors
  }
  return INITIAL_SALES
}

let salesState: ManagedSaleRecord[] = loadInitialSales()
const listeners = new Set<() => void>()

function persist(next: ManagedSaleRecord[]) {
  salesState = next
  try {
    localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(next))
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
  return salesState
}

/**
 * Registra una venta en el historial compartido, sincroniza Panel General / Dashboard (todaySalesStore)
 * y genera automáticamente el movimiento de INGRESO en Caja.
 * TODO(API): Conectar con POST /api/sales
 */
export function registerManagedSale(sale: SaleRecord): ManagedSaleRecord {
  const branch = normalizeBranch(sale.branch)
  const record: ManagedSaleRecord = {
    ...sale,
    isoDate: sale.isoDate ?? todayIso(),
    branch,
    status: sale.status ?? "Completada",
  }

  persist([record, ...salesState])

  addTodaySale({
    id: record.id,
    time: record.time.endsWith("hs") ? record.time : `${record.time} hs`,
    itemsSummary: record.items
      .map((i) => `${i.quantity}x ${i.name}`)
      .join(", "),
    paymentMethod: record.paymentSummary,
    total: record.total,
    branchId: branch === "Alta Córdoba" ? "suc-altacba" : "suc-yofre",
  })

  addCashMovement({
    concept: `Venta ${record.id} - ${record.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}`,
    paymentMethod: normalizePaymentMethod(record.paymentSummary),
    user: record.seller,
    branch,
    amount: record.total,
    type: "INCOME",
    source: "SALE",
  })

  return record
}

/**
 * Anula una venta completada:
 * 1) Marca estado "Anulada" con motivo, usuario y fecha/hora.
 * 2) Restituye stock en Inventario (incluyendo IMEIs) y registra movimiento "Anulación".
 * 3) Registra el egreso/reversa en Caja (CashFlow).
 * 4) Descuenta la venta de todaySalesStore para mantener sincronizados Panel General y Dashboard.
 * TODO(API): Conectar con POST /api/sales/:id/void
 */
export function voidManagedSale(params: {
  saleId: string
  reason: string
  userName: string
}): { ok: true; sale: ManagedSaleRecord } | { ok: false; error: string } {
  const cleanReason = params.reason.trim()
  if (!cleanReason) {
    return { ok: false, error: "Ingresá un motivo de anulación obligatorio." }
  }

  const target = salesState.find((s) => s.id === params.saleId)
  if (!target) {
    return { ok: false, error: "No se encontró el comprobante de venta." }
  }
  if (target.status === "Anulada") {
    return { ok: false, error: "Esta venta ya fue anulada previamente." }
  }

  const voidedAt = new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date())

  const updated: ManagedSaleRecord = {
    ...target,
    status: "Anulada",
    voidReason: cleanReason,
    voidedAt,
    voidedBy: params.userName,
  }

  persist(salesState.map((s) => (s.id === target.id ? updated : s)))

  // 1. Restituir stock e historial en Inventario
  restoreStockForVoidedSale({
    items: target.items.map((item) => ({
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      imeis: item.imeis,
    })),
    branch: target.branch,
    saleId: target.id,
    userName: params.userName,
    reason: cleanReason,
  })

  // 2. Reversa / egreso en Caja
  addCashMovement({
    concept: `Anulación de venta ${target.id} - ${cleanReason}`,
    paymentMethod: normalizePaymentMethod(target.paymentSummary),
    user: params.userName,
    branch: target.branch,
    amount: target.total,
    type: "EXPENSE",
    source: "VOID",
  })

  // 3. Sincronizar Panel General y Dashboard (Hoy)
  removeTodaySale(target.id)

  return { ok: true, sale: updated }
}

/**
 * Hook reactivo compartido del historial de Ventas.
 * TODO(API): Conectar con GET /api/sales
 */
export function useSalesStore() {
  const sales = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return {
    sales,
    registerSale: registerManagedSale,
    voidSale: voidManagedSale,
  }
}
