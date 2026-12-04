import { useSyncExternalStore } from "react"
import {
  BRANCH_ALTA,
  BRANCH_YOFRE,
  loadPhones,
  savePhones,
  type PhoneProduct,
  type PhoneUnit,
  type StorageUnit,
} from "./phoneStock"

export type InventoryBranch = "Yofre Norte" | "Alta Córdoba"

export type StockMovementType =
  | "Ingreso / Reposición"
  | "Venta"
  | "Transferencia Salida"
  | "Transferencia Entrada"
  | "Ajuste"
  | "Anulación"

export interface StockMovement {
  id: string
  productId: string
  productName: string
  date: string // ISO datetime
  type: StockMovementType
  /** Positivo para ingresos/entradas, negativo para ventas/salidas. */
  quantity: number
  branch: InventoryBranch
  user: string
  reason: string
}

export interface InventoryItem {
  id: string
  name: string
  category: string
  brand?: string
  model?: string
  storageValue?: number
  storageUnit?: StorageUnit
  ramGb?: number
  price: number
  /** Precio de costo: solo lo ve y edita el Administrador (riesgo R6). */
  costPrice?: number
  stockYofre: number
  stockAlta: number
  minStock: number
  /** Celular: el stock se lleva por IMEI, una unidad por IMEI. */
  tracksImei?: boolean
  units?: PhoneUnit[]
}

const INVENTORY_STORAGE_KEY = "sig_tecnomundo_inventory_items_v1"
const MOVEMENTS_STORAGE_KEY = "sig_tecnomundo_stock_movements_v1"

const countAvailable = (units: PhoneUnit[], branchId: string) =>
  units.filter((u) => u.status === "AVAILABLE" && u.branchId === branchId)
    .length

const phoneToItem = (phone: PhoneProduct): InventoryItem => ({
  ...phone,
  tracksImei: true,
  stockYofre: countAvailable(phone.units, BRANCH_YOFRE),
  stockAlta: countAvailable(phone.units, BRANCH_ALTA),
})

const itemToPhone = (item: InventoryItem): PhoneProduct => ({
  id: item.id,
  name: item.name,
  category: item.category,
  brand: item.brand,
  model: item.model,
  storageValue: item.storageValue,
  storageUnit: item.storageUnit,
  ramGb: item.ramGb,
  price: item.price,
  costPrice: item.costPrice,
  minStock: item.minStock,
  units: item.units ?? [],
})

const INITIAL_NON_PHONE_ITEMS: InventoryItem[] = [
  {
    id: "PRD-001",
    name: "Módulo Display iPhone 13 Pro",
    category: "Repuestos",
    brand: "Apple",
    model: "iPhone 13 Pro",
    price: 125000,
    costPrice: 75000,
    stockYofre: 3,
    stockAlta: 2,
    minStock: 3,
  },
  {
    id: "PRD-003",
    name: "Funda Silicona MagSafe iPhone 14",
    category: "Accesorios",
    brand: "Apple",
    model: "iPhone 14",
    price: 15000,
    costPrice: 6000,
    stockYofre: 12,
    stockAlta: 8,
    minStock: 5,
  },
  {
    id: "PRD-004",
    name: "Batería Original Motorola G22",
    category: "Repuestos",
    brand: "Motorola",
    model: "Moto G22",
    price: 35000,
    costPrice: 21000,
    stockYofre: 0,
    stockAlta: 2,
    minStock: 3,
  },
  {
    id: "PRD-005",
    name: "Auriculares JBL Tune 510BT",
    category: "Audio",
    brand: "JBL",
    model: "Tune 510BT",
    price: 45000,
    costPrice: 27000,
    stockYofre: 5,
    stockAlta: 6,
    minStock: 4,
  },
  {
    id: "PRD-006",
    name: "Cargador Samsung 25W Tipo C",
    category: "Accesorios",
    brand: "Samsung",
    model: "Super Fast 25W",
    price: 22000,
    costPrice: 12000,
    stockYofre: 15,
    stockAlta: 10,
    minStock: 10,
  },
  {
    id: "PRD-007",
    name: "SSD Kingston NV2 M.2 1TB",
    category: "Repuestos",
    brand: "Kingston",
    model: "NV2 M.2",
    storageValue: 1,
    storageUnit: "TB",
    price: 89000,
    costPrice: 62000,
    stockYofre: 4,
    stockAlta: 3,
    minStock: 2,
  },
  {
    id: "PRD-008",
    name: "Memoria MicroSD Industrial 512MB",
    category: "Accesorios",
    brand: "SanDisk",
    model: "Industrial",
    storageValue: 512,
    storageUnit: "MB",
    price: 9500,
    costPrice: 5200,
    stockYofre: 6,
    stockAlta: 4,
    minStock: 3,
  },
]

const hoursAgoIso = (hours: number) =>
  new Date(Date.now() - hours * 3_600_000).toISOString()

const INITIAL_MOVEMENTS: StockMovement[] = [
  {
    id: "SMV-101",
    productId: "CEL-001",
    productName: "Samsung Galaxy S23 Ultra 256GB",
    date: hoursAgoIso(6),
    type: "Ingreso / Reposición",
    quantity: 2,
    branch: "Yofre Norte",
    user: "Administrador Principal",
    reason: "Compra a distribuidor oficial (Remito #4421)",
  },
  {
    id: "SMV-102",
    productId: "CEL-001",
    productName: "Samsung Galaxy S23 Ultra 256GB",
    date: hoursAgoIso(3),
    type: "Transferencia Salida",
    quantity: -1,
    branch: "Yofre Norte",
    user: "Administrador Principal",
    reason: "Envío a Alta Córdoba para stock de vitrina",
  },
  {
    id: "SMV-103",
    productId: "CEL-001",
    productName: "Samsung Galaxy S23 Ultra 256GB",
    date: hoursAgoIso(3),
    type: "Transferencia Entrada",
    quantity: 1,
    branch: "Alta Córdoba",
    user: "Administrador Principal",
    reason: "Recepción desde Yofre Norte",
  },
  {
    id: "SMV-104",
    productId: "CEL-002",
    productName: "Motorola Moto G54 128GB",
    date: hoursAgoIso(28),
    type: "Ingreso / Reposición",
    quantity: 3,
    branch: "Yofre Norte",
    user: "Administrador Principal",
    reason: "Reposición semanal de equipos liberados",
  },
  {
    id: "SMV-105",
    productId: "PRD-001",
    productName: "Módulo Display iPhone 13 Pro",
    date: hoursAgoIso(5),
    type: "Venta",
    quantity: -1,
    branch: "Alta Córdoba",
    user: "Ventas Alta Cba",
    reason: "Comprobante VTA-84860",
  },
  {
    id: "SMV-106",
    productId: "PRD-001",
    productName: "Módulo Display iPhone 13 Pro",
    date: hoursAgoIso(48),
    type: "Ingreso / Reposición",
    quantity: 5,
    branch: "Yofre Norte",
    user: "Administrador Principal",
    reason: "Reposición de repuestos Apple Service Pack",
  },
  {
    id: "SMV-107",
    productId: "PRD-003",
    productName: "Funda Silicona MagSafe iPhone 14",
    date: hoursAgoIso(2),
    type: "Venta",
    quantity: -2,
    branch: "Yofre Norte",
    user: "Ventas Yofre",
    reason: "Comprobante VTA-84910",
  },
  {
    id: "SMV-108",
    productId: "PRD-003",
    productName: "Funda Silicona MagSafe iPhone 14",
    date: hoursAgoIso(18),
    type: "Anulación",
    quantity: 1,
    branch: "Alta Córdoba",
    user: "Ventas Alta Cba",
    reason: "Devolución por cambio de modelo (VTA-84750)",
  },
  {
    id: "SMV-109",
    productId: "PRD-004",
    productName: "Batería Original Motorola G22",
    date: hoursAgoIso(10),
    type: "Ajuste",
    quantity: -1,
    branch: "Yofre Norte",
    user: "Técnico Alta Cba",
    reason: "Consumo interno en taller OT-10448",
  },
  {
    id: "SMV-110",
    productId: "PRD-005",
    productName: "Auriculares JBL Tune 510BT",
    date: hoursAgoIso(4),
    type: "Venta",
    quantity: -1,
    branch: "Alta Córdoba",
    user: "Ventas Alta Cba",
    reason: "Comprobante VTA-84892",
  },
  {
    id: "SMV-111",
    productId: "PRD-006",
    productName: "Cargador Samsung 25W Tipo C",
    date: hoursAgoIso(8),
    type: "Venta",
    quantity: -2,
    branch: "Yofre Norte",
    user: "Ventas Yofre",
    reason: "Comprobante VTA-84802",
  },
  {
    id: "SMV-112",
    productId: "PRD-007",
    productName: "SSD Kingston NV2 M.2 1TB",
    date: hoursAgoIso(36),
    type: "Ingreso / Reposición",
    quantity: 7,
    branch: "Yofre Norte",
    user: "Administrador Principal",
    reason: "Stock inicial de almacenamiento NVMe",
  },
  {
    id: "SMV-113",
    productId: "PRD-008",
    productName: "Memoria MicroSD Industrial 512MB",
    date: hoursAgoIso(72),
    type: "Ingreso / Reposición",
    quantity: 10,
    branch: "Alta Córdoba",
    user: "Administrador Principal",
    reason: "Ingreso para equipos de diagnóstico",
  },
]

function loadInitialItems(): InventoryItem[] {
  const phoneItems = loadPhones().map(phoneToItem)
  try {
    const saved = localStorage.getItem(INVENTORY_STORAGE_KEY)
    if (saved) {
      const nonPhones = (JSON.parse(saved) as InventoryItem[]).filter(
        (item) => !item.tracksImei,
      )
      // Backfill optional metadata from seed for saved demo items
      const hydrated = nonPhones.map((item) => {
        const seed = INITIAL_NON_PHONE_ITEMS.find((s) => s.id === item.id)
        if (!seed) return item
        return {
          ...item,
          brand: item.brand ?? seed.brand,
          model: item.model ?? seed.model,
          storageValue: item.storageValue ?? seed.storageValue,
          storageUnit: item.storageUnit ?? seed.storageUnit,
          ramGb: item.ramGb ?? seed.ramGb,
        }
      })
      return [...phoneItems, ...hydrated]
    }
  } catch {
    // ignore storage errors
  }
  return [...phoneItems, ...INITIAL_NON_PHONE_ITEMS]
}

function loadInitialMovements(): StockMovement[] {
  try {
    const saved = localStorage.getItem(MOVEMENTS_STORAGE_KEY)
    if (saved) return JSON.parse(saved) as StockMovement[]
  } catch {
    // ignore storage errors
  }
  return INITIAL_MOVEMENTS
}

interface InventoryStoreSnapshot {
  items: InventoryItem[]
  movements: StockMovement[]
}

let snapshot: InventoryStoreSnapshot = {
  items: loadInitialItems(),
  movements: loadInitialMovements(),
}

const listeners = new Set<() => void>()

function persist(next: InventoryStoreSnapshot) {
  snapshot = next
  try {
    const phones = next.items.filter((i) => i.tracksImei).map(itemToPhone)
    savePhones(phones)
    const nonPhones = next.items.filter((i) => !i.tracksImei)
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(nonPhones))
    localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(next.movements))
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
  return snapshot
}

const newMovementId = () =>
  `SMV-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`

/**
 * Registra un movimiento en el historial compartido.
 * TODO(API): Conectar con POST /api/products/:id/movements
 */
export function recordStockMovement(
  entry: Omit<StockMovement, "id" | "date"> & { date?: string },
) {
  const movement: StockMovement = {
    id: newMovementId(),
    date: entry.date ?? new Date().toISOString(),
    ...entry,
  }
  persist({
    ...snapshot,
    movements: [movement, ...snapshot.movements],
  })
}

/**
 * Alta o edición de producto con registro automático de ajustes / ingresos en el historial.
 * TODO(API): Conectar con POST /api/products y PATCH /api/products/:id
 */
export function saveInventoryProduct(params: {
  item: InventoryItem
  mode: "create" | "edit"
  editingOriginalId: string | null
  userName: string
}) {
  const { item, mode, editingOriginalId, userName } = params
  const addedMovements: StockMovement[] = []
  const now = new Date().toISOString()

  if (mode === "create") {
    if (item.stockYofre > 0) {
      addedMovements.push({
        id: newMovementId(),
        productId: item.id,
        productName: item.name,
        date: now,
        type: "Ingreso / Reposición",
        quantity: item.stockYofre,
        branch: "Yofre Norte",
        user: userName,
        reason: "Stock inicial al crear producto",
      })
    }
    if (item.stockAlta > 0) {
      addedMovements.push({
        id: newMovementId(),
        productId: item.id,
        productName: item.name,
        date: now,
        type: "Ingreso / Reposición",
        quantity: item.stockAlta,
        branch: "Alta Córdoba",
        user: userName,
        reason: "Stock inicial al crear producto",
      })
    }
    persist({
      items: [item, ...snapshot.items],
      movements: [...addedMovements, ...snapshot.movements],
    })
    return
  }

  const previous = snapshot.items.find((p) => p.id === editingOriginalId)
  if (previous) {
    const deltaYofre = item.stockYofre - previous.stockYofre
    const deltaAlta = item.stockAlta - previous.stockAlta
    if (deltaYofre !== 0) {
      addedMovements.push({
        id: newMovementId(),
        productId: item.id,
        productName: item.name,
        date: now,
        type: deltaYofre > 0 ? "Ingreso / Reposición" : "Ajuste",
        quantity: deltaYofre,
        branch: "Yofre Norte",
        user: userName,
        reason: "Actualización manual desde Inventario",
      })
    }
    if (deltaAlta !== 0) {
      addedMovements.push({
        id: newMovementId(),
        productId: item.id,
        productName: item.name,
        date: now,
        type: deltaAlta > 0 ? "Ingreso / Reposición" : "Ajuste",
        quantity: deltaAlta,
        branch: "Alta Córdoba",
        user: userName,
        reason: "Actualización manual desde Inventario",
      })
    }
  }

  persist({
    items: snapshot.items.map((p) => (p.id === editingOriginalId ? item : p)),
    movements: [...addedMovements, ...snapshot.movements],
  })
}

/**
 * Elimina un producto del inventario compartido.
 * TODO(API): Conectar con DELETE /api/products/:id
 */
export function deleteInventoryProduct(productId: string) {
  persist({
    ...snapshot,
    items: snapshot.items.filter((item) => item.id !== productId),
  })
}

/**
 * Actualización masiva de precios.
 * TODO(API): Conectar con POST /api/products/bulk-price
 */
export function applyBulkInventoryPriceUpdate(params: {
  selectedIds: string[]
  bulkCategory: string
  factor: number
}) {
  const { selectedIds, bulkCategory, factor } = params
  const nextItems = snapshot.items.map((item) => {
    const shouldUpdate =
      selectedIds.length > 0
        ? selectedIds.includes(item.id)
        : bulkCategory === "Todas las categorías" ||
          item.category === bulkCategory
    if (!shouldUpdate) return item
    return { ...item, price: Math.max(0, Math.round(item.price * factor)) }
  })
  persist({ ...snapshot, items: nextItems })
}

/**
 * Transfiere stock entre sucursales, actualiza IMEIs si el producto usa tracksImei
 * y registra automáticamente Transferencia Salida + Transferencia Entrada en el historial.
 * TODO(API): Conectar con POST /api/products/transfer
 */
export function transferInventoryStock(params: {
  productId: string
  fromBranch: InventoryBranch
  toBranch: InventoryBranch
  quantity: number
  userName: string
  note?: string
}): { ok: true; productName: string } | { ok: false; error: string } {
  const { productId, fromBranch, toBranch, quantity, userName, note } = params

  if (fromBranch === toBranch) {
    return {
      ok: false,
      error: "La sucursal de destino debe ser diferente a la de origen.",
    }
  }

  const qty = Math.floor(quantity)
  if (!Number.isFinite(qty) || qty < 1) {
    return { ok: false, error: "Ingresá una cantidad válida mayor a 0." }
  }

  const target = snapshot.items.find((item) => item.id === productId)
  if (!target) {
    return { ok: false, error: "Producto no encontrado en el inventario." }
  }

  const available =
    fromBranch === "Yofre Norte" ? target.stockYofre : target.stockAlta

  if (qty > available) {
    return {
      ok: false,
      error: `Stock insuficiente en ${fromBranch} (disponible: ${available} un.).`,
    }
  }

  const fromBranchId =
    fromBranch === "Yofre Norte" ? BRANCH_YOFRE : BRANCH_ALTA
  const toBranchId = toBranch === "Yofre Norte" ? BRANCH_YOFRE : BRANCH_ALTA

  let updatedItem: InventoryItem
  if (target.tracksImei && target.units) {
    let moved = 0
    const nextUnits = target.units.map((unit) => {
      if (
        moved < qty &&
        unit.status === "AVAILABLE" &&
        unit.branchId === fromBranchId
      ) {
        moved += 1
        return { ...unit, branchId: toBranchId }
      }
      return unit
    })
    updatedItem = {
      ...target,
      units: nextUnits,
      stockYofre: countAvailable(nextUnits, BRANCH_YOFRE),
      stockAlta: countAvailable(nextUnits, BRANCH_ALTA),
    }
  } else {
    updatedItem = {
      ...target,
      stockYofre:
        fromBranch === "Yofre Norte"
          ? target.stockYofre - qty
          : target.stockYofre + qty,
      stockAlta:
        fromBranch === "Alta Córdoba"
          ? target.stockAlta - qty
          : target.stockAlta + qty,
    }
  }

  const now = new Date().toISOString()
  const cleanNote = note?.trim()
  const outMovement: StockMovement = {
    id: newMovementId(),
    productId: target.id,
    productName: target.name,
    date: now,
    type: "Transferencia Salida",
    quantity: -qty,
    branch: fromBranch,
    user: userName,
    reason: cleanNote
      ? `Hacia ${toBranch} · ${cleanNote}`
      : `Transferencia hacia ${toBranch}`,
  }
  const inMovement: StockMovement = {
    id: newMovementId(),
    productId: target.id,
    productName: target.name,
    date: now,
    type: "Transferencia Entrada",
    quantity: qty,
    branch: toBranch,
    user: userName,
    reason: cleanNote
      ? `Desde ${fromBranch} · ${cleanNote}`
      : `Transferencia desde ${fromBranch}`,
  }

  persist({
    items: snapshot.items.map((item) =>
      item.id === target.id ? updatedItem : item,
    ),
    movements: [inMovement, outMovement, ...snapshot.movements],
  })

  return { ok: true, productName: target.name }
}

/**
 * Restituye el stock de los ítems de una venta anulada en la sucursal correspondiente
 * y registra automáticamente un movimiento de tipo "Anulación" en el historial de cada producto.
 * TODO(API): Conectar con POST /api/sales/:id/void
 */
export function restoreStockForVoidedSale(params: {
  items: {
    id: string
    name: string
    quantity: number
    imeis?: string[]
  }[]
  branch: InventoryBranch
  saleId: string
  userName: string
  reason: string
}) {
  const { items, branch, saleId, userName, reason } = params
  const now = new Date().toISOString()
  const branchId = branch === "Yofre Norte" ? BRANCH_YOFRE : BRANCH_ALTA
  const addedMovements: StockMovement[] = []

  const nextItems = snapshot.items.map((product) => {
    const soldLine = items.find(
      (line) =>
        line.id === product.id ||
        line.name.toLowerCase() === product.name.toLowerCase(),
    )
    if (!soldLine) return product

    addedMovements.push({
      id: newMovementId(),
      productId: product.id,
      productName: product.name,
      date: now,
      type: "Anulación",
      quantity: soldLine.quantity,
      branch,
      user: userName,
      reason: `Anulación ${saleId} · ${reason}`,
    })

    if (product.tracksImei && product.units) {
      const imeiSet = new Set(soldLine.imeis ?? [])
      const nextUnits = product.units.map((u) =>
        imeiSet.has(u.imei)
          ? { ...u, status: "AVAILABLE" as const, branchId }
          : u,
      )
      return {
        ...product,
        units: nextUnits,
        stockYofre: countAvailable(nextUnits, BRANCH_YOFRE),
        stockAlta: countAvailable(nextUnits, BRANCH_ALTA),
      }
    }

    return {
      ...product,
      stockYofre:
        branch === "Yofre Norte"
          ? product.stockYofre + soldLine.quantity
          : product.stockYofre,
      stockAlta:
        branch === "Alta Córdoba"
          ? product.stockAlta + soldLine.quantity
          : product.stockAlta,
    }
  })

  // Si algún ítem vendido no estaba en el listado base, igual dejamos trazabilidad
  for (const soldLine of items) {
    const alreadyLogged = addedMovements.some(
      (m) =>
        m.productId === soldLine.id ||
        m.productName.toLowerCase() === soldLine.name.toLowerCase(),
    )
    if (!alreadyLogged) {
      addedMovements.push({
        id: newMovementId(),
        productId: soldLine.id,
        productName: soldLine.name,
        date: now,
        type: "Anulación",
        quantity: soldLine.quantity,
        branch,
        user: userName,
        reason: `Anulación ${saleId} · ${reason}`,
      })
    }
  }

  persist({
    items: nextItems,
    movements: [...addedMovements, ...snapshot.movements],
  })
}

/**
 * Hook reactivo compartido para Inventario y Movimientos de Stock.
 * TODO(API): Reemplazar por React Query / fetch contra /api/products cuando el backend esté activo.
 */
export function useInventoryStore() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return {
    items: state.items,
    movements: state.movements,
    saveProduct: saveInventoryProduct,
    deleteProduct: deleteInventoryProduct,
    applyBulkPriceUpdate: applyBulkInventoryPriceUpdate,
    transferStock: transferInventoryStock,
    recordMovement: recordStockMovement,
  }
}
