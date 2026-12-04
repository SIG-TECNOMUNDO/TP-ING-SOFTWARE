import { useSyncExternalStore } from "react"
import { addCashMovement } from "./cashFlowStore"

export type ServiceBranch = "Yofre Norte" | "Alta Córdoba"
export type DeviceType = "Smartphone" | "Tablet" | "Notebook" | "PC" | "Consola" | "Otro"

export interface OrderHistoryEntry {
  date: string
  user: string
  action: string
  note: string
}

export interface OrderDeliveryPayment {
  deliveredAt: string
  amount: number
  paymentMethod: "Efectivo" | "Tarjeta" | "Transferencia" | "Mixto"
  note?: string
  collectedBy: string
}

export interface ServiceOrderRecord {
  id: string
  client: string
  dni: string
  phone: string
  email: string
  device: string
  deviceType: DeviceType
  brand: string
  imei: string
  unlockPin: string
  accessories: string
  technician: string
  issue: string
  observations: string
  technicalReport: string
  status: string
  date: string
  createdDate: string // YYYY-MM-DD
  isOverdue: boolean
  branch: ServiceBranch
  priority: string
  partsCost: number
  laborCost: number
  advancePaid: number
  budgetStatus: string
  totalCost: number
  history: OrderHistoryEntry[]
  deliveryPayment?: OrderDeliveryPayment
}

export const TECHNICIANS_BY_BRANCH: Record<ServiceBranch, string[]> = {
  "Yofre Norte": ["Técnico Yofre", "Lucas Méndez (Taller Yofre)"],
  "Alta Córdoba": ["Técnico Alta Cba", "Matías Herrera (Taller Alta Cba)"],
}

export const ALL_TECHNICIANS: string[] = [
  "Sin asignar",
  ...TECHNICIANS_BY_BRANCH["Yofre Norte"],
  ...TECHNICIANS_BY_BRANCH["Alta Córdoba"],
]

const ORDERS_STORAGE_KEY = "sig_tecnomundo_service_orders_v1"

const daysAgoIso = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

const formatNowLabel = () =>
  new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date())

const INITIAL_ORDERS: ServiceOrderRecord[] = [
  {
    id: "10452",
    client: "Martín Pérez",
    dni: "32.456.789",
    phone: "351-555-4321",
    email: "martin.p@email.com",
    device: "Samsung S22 Ultra",
    deviceType: "Smartphone",
    brand: "Samsung",
    imei: "354123098765432",
    unlockPin: "Patrón en L / PIN 2580",
    accessories: "Funda de silicona transparente, bandeja SIM",
    technician: "Técnico Alta Cba",
    issue: "Módulo astillado por caída, el táctil funciona a medias.",
    observations:
      "Rayones leves en los marcos laterales inferiores, ingresa apagado.",
    technicalReport:
      "Se corroboró el daño severo en el módulo OLED tras caída frontal. Placa lógica y circuito de carga en perfecto estado. Se procede al reemplazo por repuesto original Service Pack.",
    status: "En Reparación",
    date: "Hoy, 14:30",
    createdDate: daysAgoIso(0),
    isOverdue: false,
    branch: "Alta Córdoba",
    priority: "Normal (48-72 hs)",
    partsCost: 125000,
    laborCost: 35000,
    advancePaid: 30000,
    budgetStatus: "Aprobado",
    totalCost: 160000,
    history: [
      {
        date: "Hoy 14:30",
        user: "Técnico Alta Cba",
        action: "Actualizó estado a En Reparación",
        note: "Se comenzó a reemplazar el módulo OLED.",
      },
      {
        date: "Hoy 10:15",
        user: "Admin",
        action: "Presupuesto Aprobado",
        note: "El cliente aceptó el presupuesto vía WhatsApp.",
      },
      {
        date: "Ayer 16:20",
        user: "Ventas Alta Cba",
        action: "Orden Creada",
        note: "Ingresa equipo por mostrador.",
      },
    ],
  },
  {
    id: "10451",
    client: "Laura Gómez",
    dni: "28.123.456",
    phone: "351-444-9876",
    email: "laurag@email.com",
    device: "iPhone 13 Pro",
    deviceType: "Smartphone",
    brand: "Apple",
    imei: "358741009912345",
    unlockPin: "Sin clave",
    accessories: "Sin accesorios",
    technician: "Técnico Yofre",
    issue: "No carga, pin dañado",
    observations: "Puerto con sulfato visible.",
    technicalReport:
      "Limpieza ultrasónica y reemplazo completo de flex de carga Lightning. Carga rápida verificada al 100%.",
    status: "Listo para Entrega",
    date: "Hoy, 12:15",
    createdDate: daysAgoIso(0),
    isOverdue: false,
    branch: "Yofre Norte",
    priority: "Normal (48-72 hs)",
    partsCost: 26000,
    laborCost: 22000,
    advancePaid: 10000,
    budgetStatus: "Aprobado",
    totalCost: 48000,
    history: [
      {
        date: "Hoy 12:15",
        user: "Técnico Yofre",
        action: "Actualizó estado a Listo para Entrega",
        note: "Pruebas de carga superadas correctamente.",
      },
      {
        date: "Ayer 11:00",
        user: "Ventas Yofre",
        action: "Orden Creada",
        note: "Equipo recepcionado con seña de $10.000.",
      },
    ],
  },
  {
    id: "10450",
    client: "Carlos Ruiz",
    dni: "40.987.654",
    phone: "351-777-1122",
    email: "carlos.ruiz@empresa.com.ar",
    device: "Notebook HP Pavilion",
    deviceType: "Notebook",
    brand: "HP",
    imei: "5CD1248KLM",
    unlockPin: "Solicitar al cliente",
    accessories: "Cargador original 65W",
    technician: "Sin asignar",
    issue: "Mantenimiento y pasta térmica",
    observations: "Ventilador ruidoso y alta temperatura al encender.",
    technicalReport: "Pendiente de apertura y evaluación térmica.",
    status: "Ingresado",
    date: "Hace 3 días, 10:40",
    createdDate: daysAgoIso(3),
    isOverdue: true,
    branch: "Alta Córdoba",
    priority: "Normal (48-72 hs)",
    partsCost: 12000,
    laborCost: 23000,
    advancePaid: 0,
    budgetStatus: "Pendiente de Aprobación",
    totalCost: 35000,
    history: [
      {
        date: "Hace 3 días 10:40",
        user: "Ventas Alta Cba",
        action: "Orden Creada",
        note: "Ingresa notebook con cargador original.",
      },
    ],
  },
  {
    id: "10449",
    client: "Ana Martínez",
    dni: "35.654.321",
    phone: "351-222-3344",
    email: "ana.m@email.com",
    device: "Motorola Edge 30",
    deviceType: "Smartphone",
    brand: "Motorola",
    imei: "356910223344551",
    unlockPin: "No enciende",
    accessories: "Bandeja SIM",
    technician: "Técnico Yofre",
    issue: "Corto en placa principal (mojado)",
    observations: "Ingresó húmedo luego de caída al agua.",
    technicalReport:
      "Sulfatación severa en línea principal y PMIC en corto irreversible. Sin solución técnica viable.",
    status: "Sin Solución",
    date: "Ayer, 18:20",
    createdDate: daysAgoIso(1),
    isOverdue: false,
    branch: "Yofre Norte",
    priority: "Normal (48-72 hs)",
    partsCost: 0,
    laborCost: 0,
    advancePaid: 0,
    budgetStatus: "Rechazado",
    totalCost: 0,
    history: [
      {
        date: "Ayer 18:20",
        user: "Técnico Yofre",
        action: "Actualizó estado a Sin Solución",
        note: "Se informó al cliente para retiro sin cargo.",
      },
    ],
  },
  {
    id: "10448",
    client: "Diego Fernández",
    dni: "29.876.543",
    phone: "351-666-8899",
    email: "diego.fernandez@gmail.com",
    device: "iPad Air 5",
    deviceType: "Tablet",
    brand: "Apple",
    imei: "DMQX9210PQW",
    unlockPin: "PIN 1234",
    accessories: "Funda magnética",
    technician: "Técnico Alta Cba",
    issue: "Reemplazo de batería agotada",
    observations: "Pantalla intacta, batería inflada levemente.",
    technicalReport:
      "Batería con 820 ciclos y salud al 64%. Presupuesto enviado para cambio por repuesto original.",
    status: "En Diagnóstico",
    date: "Hace 4 días, 15:10",
    createdDate: daysAgoIso(4),
    isOverdue: true,
    branch: "Alta Córdoba",
    priority: "Normal (48-72 hs)",
    partsCost: 62000,
    laborCost: 30000,
    advancePaid: 20000,
    budgetStatus: "Pendiente de Aprobación",
    totalCost: 92000,
    history: [
      {
        date: "Hace 4 días 15:10",
        user: "Ventas Alta Cba",
        action: "Orden Creada",
        note: "Seña registrada de $20.000.",
      },
    ],
  },
  {
    id: "10447",
    client: "Sofía López",
    dni: "42.123.987",
    phone: "351-333-2211",
    email: "sofia.lopez@hotmail.com",
    device: "iPhone 11",
    deviceType: "Smartphone",
    brand: "Apple",
    imei: "353901122334455",
    unlockPin: "Retirado",
    accessories: "Ninguno",
    technician: "Técnico Yofre",
    issue: "Flex botón de encendido",
    observations: "Botón hundido.",
    technicalReport:
      "Reemplazo de flex power completo y prueba de encendido/bloqueo exitosa.",
    status: "Entregado",
    date: "Hace 6 días",
    createdDate: daysAgoIso(6),
    isOverdue: false,
    branch: "Yofre Norte",
    priority: "Normal (48-72 hs)",
    partsCost: 18000,
    laborCost: 20000,
    advancePaid: 0,
    budgetStatus: "Aprobado",
    totalCost: 38000,
    history: [
      {
        date: "Hace 5 días 17:30",
        user: "Ventas Yofre",
        action: "Entregado y Cobrado ($ 38.000)",
        note: "Abonó en Efectivo. Garantía de 90 días entregada.",
      },
    ],
    deliveryPayment: {
      deliveredAt: daysAgoIso(5),
      amount: 38000,
      paymentMethod: "Efectivo",
      collectedBy: "Ventas Yofre",
    },
  },
]

function loadInitialOrders(): ServiceOrderRecord[] {
  try {
    const saved = localStorage.getItem(ORDERS_STORAGE_KEY)
    if (saved) return JSON.parse(saved) as ServiceOrderRecord[]
  } catch {
    // ignore storage errors
  }
  return INITIAL_ORDERS
}

let ordersState: ServiceOrderRecord[] = loadInitialOrders()
const listeners = new Set<() => void>()

function persist(next: ServiceOrderRecord[]) {
  ordersState = next
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next))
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
  return ordersState
}

/**
 * Crea una nueva orden de servicio técnico y la persiste en el estado compartido.
 * TODO(API): Conectar con POST /api/orders
 */
export function createServiceOrder(params: {
  client: string
  dni: string
  phone: string
  email: string
  deviceType: DeviceType
  brand: string
  model: string
  imei: string
  unlockPin: string
  accessories: string
  issue: string
  observations: string
  branch: ServiceBranch
  priority: string
  technician: string
  advancePaid: number
  userName: string
}): ServiceOrderRecord {
  const numericIds = ordersState
    .map((o) => Number(o.id))
    .filter((n) => Number.isFinite(n))
  const nextId = String((numericIds.length ? Math.max(...numericIds) : 10452) + 1)
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, "0")
  const mm = String(now.getMinutes()).padStart(2, "0")

  const created: ServiceOrderRecord = {
    id: nextId,
    client: params.client.trim(),
    dni: params.dni.trim() || "Sin especificar",
    phone: params.phone.trim(),
    email: params.email.trim() || "-",
    device: `${params.brand.trim()} ${params.model.trim()}`.trim(),
    deviceType: params.deviceType,
    brand: params.brand.trim(),
    imei: params.imei.trim() || "Sin especificar",
    unlockPin: params.unlockPin.trim() || "Sin clave",
    accessories: params.accessories.trim() || "Sin accesorios",
    technician: params.technician || "Sin asignar",
    issue: params.issue.trim(),
    observations: params.observations.trim() || "Sin observaciones.",
    technicalReport: "Pendiente de diagnóstico técnico.",
    status: "Ingresado",
    date: `Hoy, ${hh}:${mm}`,
    createdDate: daysAgoIso(0),
    isOverdue: false,
    branch: params.branch,
    priority: params.priority,
    partsCost: 0,
    laborCost: 0,
    advancePaid: Math.max(0, Math.round(params.advancePaid)),
    budgetStatus: "Pendiente de Aprobación",
    totalCost: 0,
    history: [
      {
        date: formatNowLabel(),
        user: params.userName,
        action: "Orden Creada",
        note: `Técnico asignado: ${params.technician || "Sin asignar"}.${
          params.advancePaid > 0
            ? ` Seña recibida: $ ${Math.round(params.advancePaid).toLocaleString("es-AR")}.`
            : ""
        }`,
      },
    ],
  }

  persist([created, ...ordersState])
  return created
}

/**
 * Actualiza los datos generales de una orden.
 * TODO(API): Conectar con PATCH /api/orders/:id
 */
export function updateServiceOrder(
  id: string,
  patch: Partial<ServiceOrderRecord>,
  historyEntry?: { action: string; note: string; user: string },
) {
  const next = ordersState.map((order) => {
    if (order.id !== id) return order
    const merged: ServiceOrderRecord = {
      ...order,
      ...patch,
    }
    merged.totalCost = merged.partsCost + merged.laborCost
    if (historyEntry) {
      merged.history = [
        {
          date: formatNowLabel(),
          user: historyEntry.user,
          action: historyEntry.action,
          note: historyEntry.note,
        },
        ...order.history,
      ]
    }
    return merged
  })
  persist(next)
}

/**
 * Asigna o reasigna un técnico a la orden y deja registro en el historial.
 * TODO(API): Conectar con PATCH /api/orders/:id/technician
 */
export function assignOrderTechnician(
  id: string,
  technician: string,
  userName: string,
) {
  updateServiceOrder(
    id,
    { technician },
    {
      user: userName,
      action: "Técnico asignado",
      note:
        technician === "Sin asignar"
          ? "La orden quedó sin técnico asignado."
          : `Asignada a ${technician}.`,
    },
  )
}

/**
 * Cambia estado de la orden (cuando no es Entrega con cobro).
 * TODO(API): Conectar con PATCH /api/orders/:id/status
 */
export function updateOrderStatus(
  id: string,
  status: string,
  userName: string,
  note?: string,
) {
  updateServiceOrder(
    id,
    { status },
    {
      user: userName,
      action: `Actualizó estado a ${status}`,
      note: note?.trim() || `Estado actualizado a ${status}.`,
    },
  )
}

/**
 * Entrega y cobra la orden:
 * 1) Cambia estado a "Entregado" y guarda fecha/hora + pago de entrega.
 * 2) Agrega registro en la trazabilidad de la orden.
 * 3) Crea automáticamente el movimiento de INGRESO en Caja (CashFlow).
 * TODO(API): Conectar con POST /api/orders/:id/deliver
 */
export function deliverAndChargeOrder(params: {
  orderId: string
  amount: number
  paymentMethod: "Efectivo" | "Tarjeta" | "Transferencia" | "Mixto"
  note?: string
  userName: string
}): ServiceOrderRecord | null {
  const target = ordersState.find((o) => o.id === params.orderId)
  if (!target) return null

  const cleanAmount = Math.max(0, Math.round(params.amount))
  const deliveredAt = formatNowLabel()
  const cleanNote = params.note?.trim()

  const deliveryPayment: OrderDeliveryPayment = {
    deliveredAt,
    amount: cleanAmount,
    paymentMethod: params.paymentMethod,
    note: cleanNote,
    collectedBy: params.userName,
  }

  updateServiceOrder(
    target.id,
    {
      status: "Entregado",
      isOverdue: false,
      deliveryPayment,
    },
    {
      user: params.userName,
      action: `Entregado y Cobrado ($ ${cleanAmount.toLocaleString("es-AR")})`,
      note: cleanNote
        ? `Medio: ${params.paymentMethod} · ${cleanNote}`
        : `Cobrado con ${params.paymentMethod}. Ingreso registrado en Caja.`,
    },
  )

  if (cleanAmount > 0) {
    addCashMovement({
      concept: `Servicio Técnico - OT-${target.id}${cleanNote ? ` (${cleanNote})` : ""}`,
      paymentMethod:
        params.paymentMethod === "Mixto" ? "Efectivo" : params.paymentMethod,
      user: params.userName,
      branch: target.branch,
      amount: cleanAmount,
      type: "INCOME",
      source: "SAT",
    })
  }

  return ordersState.find((o) => o.id === target.id) ?? null
}

/**
 * Hook reactivo compartido de Servicio Técnico (SAT).
 * TODO(API): Conectar con GET /api/orders
 */
export function useOrdersStore() {
  const orders = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return {
    orders,
    createOrder: createServiceOrder,
    updateOrder: updateServiceOrder,
    assignTechnician: assignOrderTechnician,
    updateStatus: updateOrderStatus,
    deliverAndCharge: deliverAndChargeOrder,
  }
}
