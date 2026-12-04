import type { Branch } from "../types"
import type { TodaySaleRow } from "./todaySalesStore"
import type { CashMovement } from "./cashFlowStore"
import type { ServiceOrderRecord } from "./ordersStore"

export type AnalyticsDateRange = "today" | "7d" | "month" | "custom"

export interface CustomDateFilter {
  from: string
  to: string
}

export interface RevenueSeriesPoint {
  label: string
  ventas: number
  servicioTecnico: number
}

export interface PaymentMethodSlice {
  name: string
  value: number
  percentage: number
  color: string
  operations: number
}

export interface ServiceStatusMetric {
  status:
    | "Ingresado"
    | "En Diagnóstico"
    | "En Reparación"
    | "Listo para Entrega"
    | "Entregado"
    | "Sin Solución"
  count: number
  color: string
  badgeClass: string
}

export interface TopProductMetric {
  id: string
  name: string
  category: string
  units: number
  revenue: number
}

export interface BranchComparisonMetric {
  branchId: string
  branchName: string
  salesRevenue: number
  serviceRevenue: number
  totalRevenue: number
  ordersCompleted: number
  sharePercent: number
}

export interface AnalyticsSnapshot {
  periodLabel: string
  kpis: {
    totalRevenue: number
    salesRevenue: number
    serviceRevenue: number
    revenueTrendPct: number
    estimatedProfit: number
    cashBalance: number
    profitMarginPct: number
    profitTrendPct: number
    averageTicket: number
    operationsCount: number
    ticketTrendPct: number
    completedOrders: number
    avgRepairHours: number
    ordersTrendPct: number
  }
  revenueEvolution: RevenueSeriesPoint[]
  paymentBreakdown: PaymentMethodSlice[]
  serviceStatusCounts: ServiceStatusMetric[]
  topProducts: TopProductMetric[]
  branchComparison: BranchComparisonMetric[]
}

const BRANCH_YOFRE_ID = "suc-yofre"
const BRANCH_ALTA_ID = "suc-altacba"

const PAYMENT_COLORS: Record<string, string> = {
  Efectivo: "#00559D",
  Tarjeta: "#F56C00",
  Transferencia: "#0EA5E9",
  "Billeteras / Mixto": "#6366F1",
}

function normalizePaymentBucket(
  rawMethod: string,
): "Efectivo" | "Tarjeta" | "Transferencia" | "Billeteras / Mixto" {
  const lower = rawMethod.toLowerCase()
  if (lower.includes("mixto") || lower.includes("mercado") || lower.includes("billetera")) {
    return "Billeteras / Mixto"
  }
  if (lower.includes("tarjeta") || lower.includes("crédito") || lower.includes("débito")) {
    return "Tarjeta"
  }
  if (lower.includes("transferencia")) {
    return "Transferencia"
  }
  return "Efectivo"
}

function parseSlotIndex(timeStr: string): number {
  const match = timeStr.match(/(\d{1,2})/)
  const hour = match ? Number(match[1]) : 17
  if (hour < 11) return 0
  if (hour < 13) return 1
  if (hour < 15) return 2
  if (hour < 17) return 3
  return 4
}

function daysBetween(from: string, to: string): number {
  if (!from || !to) return 14
  const start = new Date(`${from}T00:00:00`)
  const end = new Date(`${to}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 14
  const diff = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1
  return Math.max(1, Math.min(90, diff))
}

function formatShortIsoDate(iso: string): string {
  if (!iso) return "—"
  const [y, m, d] = iso.split("-")
  if (!y || !m || !d) return iso
  return `${d}/${m}`
}

/**
 * Construye el snapshot analítico para el Dashboard v1.
 *
 * TODO(API): Reemplazar los cálculos mock por llamadas reales cuando el backend esté activo:
 * - KPIs y evolución: GET /api/dashboard/analytics?range=...&from=...&to=...&branchId=...
 * - Medios de pago / cierre: GET /api/reports/cash-closing.csv (o futuro /api/reports/payment-summary)
 * - Top 5 productos: GET /api/reports/top-products.csv (o futuro /api/reports/top-products)
 * - Estado de órdenes: GET /api/orders?branchId=...
 */
export function buildAnalyticsSnapshot(params: {
  range: AnalyticsDateRange
  customRange: CustomDateFilter
  branchId: string
  branches: Branch[]
  todaySales: TodaySaleRow[]
  cashMovements?: CashMovement[]
  orders?: ServiceOrderRecord[]
}): AnalyticsSnapshot {
  const {
    range,
    customRange,
    branchId,
    branches,
    todaySales,
    cashMovements = [],
    orders = [],
  } = params

  const yofreWeight = 0.57
  const altaWeight = 0.43
  const branchMultiplier =
    !branchId
      ? 1
      : branchId === BRANCH_YOFRE_ID
        ? yofreWeight
        : branchId === BRANCH_ALTA_ID
          ? altaWeight
          : 0.5

  const branchNameById = (id: string, fallback: string) =>
    branches.find((b) => b.id === id)?.name ?? fallback

  // --- MODO "HOY": Sincronizado en tiempo real con todaySalesTotal del Panel General ---
  if (range === "today") {
    const scopedSales = branchId
      ? todaySales.filter((s) => (s.branchId ?? BRANCH_YOFRE_ID) === branchId)
      : todaySales

    const salesRevenue = scopedSales.reduce((acc, s) => acc + s.total, 0)

    const yofreSales = todaySales
      .filter((s) => (s.branchId ?? BRANCH_YOFRE_ID) === BRANCH_YOFRE_ID)
      .reduce((acc, s) => acc + s.total, 0)
    const altaSales = todaySales
      .filter((s) => s.branchId === BRANCH_ALTA_ID)
      .reduce((acc, s) => acc + s.total, 0)

    // Sumar en vivo cobros de SAT entregados hoy desde cashFlowStore
    const todayPrefix = new Date().toISOString().slice(0, 10)
    const liveSatMovementsToday = cashMovements.filter(
      (m) =>
        m.type === "INCOME" &&
        m.source === "SAT" &&
        m.concept.startsWith("Servicio Técnico - OT-") &&
        m.date.slice(0, 10) === todayPrefix,
    )
    const liveSatYofre = liveSatMovementsToday
      .filter((m) => (m.branch ?? "Yofre Norte") === "Yofre Norte")
      .reduce((acc, m) => acc + m.amount, 0)
    const liveSatAlta = liveSatMovementsToday
      .filter((m) => m.branch === "Alta Córdoba")
      .reduce((acc, m) => acc + m.amount, 0)

    const yofreServiceToday = 215000 + liveSatYofre
    const altaServiceToday = 168000 + liveSatAlta
    const serviceRevenue = !branchId
      ? yofreServiceToday + altaServiceToday
      : branchId === BRANCH_YOFRE_ID
        ? yofreServiceToday
        : altaServiceToday

    const liveVoidExpensesToday = cashMovements
      .filter(
        (m) =>
          m.type === "EXPENSE" &&
          m.source === "VOID" &&
          m.date.slice(0, 10) === todayPrefix &&
          (!branchId ||
            (branchId === BRANCH_YOFRE_ID &&
              (m.branch ?? "Yofre Norte") === "Yofre Norte") ||
            (branchId === BRANCH_ALTA_ID && m.branch === "Alta Córdoba")),
      )
      .reduce((acc, m) => acc + m.amount, 0)

    const totalRevenue = salesRevenue + serviceRevenue
    const estimatedExpenses = Math.round(totalRevenue * 0.61)
    const estimatedProfit = totalRevenue - estimatedExpenses
    const cashBalance = Math.max(
      0,
      Math.round(totalRevenue - Math.round(totalRevenue * 0.14)) -
        liveVoidExpensesToday,
    )
    const profitMarginPct =
      totalRevenue > 0 ? Math.round((estimatedProfit / totalRevenue) * 100) : 0

    const extraSatOps = liveSatMovementsToday.filter(
      (m) =>
        !branchId ||
        (branchId === BRANCH_YOFRE_ID &&
          (m.branch ?? "Yofre Norte") === "Yofre Norte") ||
        (branchId === BRANCH_ALTA_ID && m.branch === "Alta Córdoba"),
    ).length
    const servicePaidOps =
      (!branchId ? 5 : branchId === BRANCH_YOFRE_ID ? 3 : 2) + extraSatOps
    const operationsCount = scopedSales.length + servicePaidOps
    const averageTicket =
      operationsCount > 0 ? Math.round(totalRevenue / operationsCount) : 0

    const completedOrders =
      (!branchId ? 12 : branchId === BRANCH_YOFRE_ID ? 7 : 5) + extraSatOps
    const avgRepairHours =
      branchId === BRANCH_ALTA_ID ? 17.5 : branchId === BRANCH_YOFRE_ID ? 19.2 : 18.4

    // Evolución por franja horaria (la suma de ventas coincide exactamente con salesRevenue)
    const slotLabels = ["09-11 hs", "11-13 hs", "13-15 hs", "15-17 hs", "17-19 hs"]
    const ventasBySlot = [0, 0, 0, 0, 0]
    for (const sale of scopedSales) {
      ventasBySlot[parseSlotIndex(sale.time)] += sale.total
    }
    const baseServiceSlots = [48000, 74000, 96000, 102000, 63000]
    const serviceBySlot = baseServiceSlots.map((v) =>
      Math.round(v * branchMultiplier),
    )
    const serviceSlotDiff =
      serviceRevenue - serviceBySlot.reduce((a, b) => a + b, 0)
    serviceBySlot[3] += serviceSlotDiff

    const revenueEvolution: RevenueSeriesPoint[] = slotLabels.map((label, idx) => ({
      label,
      ventas: ventasBySlot[idx],
      servicioTecnico: serviceBySlot[idx],
    }))

    // Medios de pago sincronizados con las ventas de hoy + cobros de taller de hoy
    const bucketTotals: Record<string, { value: number; operations: number }> = {
      Efectivo: { value: Math.round(serviceRevenue * 0.34), operations: Math.max(1, Math.round(servicePaidOps * 0.4)) },
      Tarjeta: { value: Math.round(serviceRevenue * 0.31), operations: Math.max(1, Math.round(servicePaidOps * 0.3)) },
      Transferencia: { value: Math.round(serviceRevenue * 0.25), operations: Math.max(1, Math.round(servicePaidOps * 0.2)) },
      "Billeteras / Mixto": { value: 0, operations: 0 },
    }
    bucketTotals["Billeteras / Mixto"].value =
      serviceRevenue -
      bucketTotals.Efectivo.value -
      bucketTotals.Tarjeta.value -
      bucketTotals.Transferencia.value
    bucketTotals["Billeteras / Mixto"].operations = Math.max(
      0,
      servicePaidOps -
        bucketTotals.Efectivo.operations -
        bucketTotals.Tarjeta.operations -
        bucketTotals.Transferencia.operations,
    )

    for (const sale of scopedSales) {
      const bucket = normalizePaymentBucket(sale.paymentMethod)
      bucketTotals[bucket].value += sale.total
      bucketTotals[bucket].operations += 1
    }

    const paymentSum = Object.values(bucketTotals).reduce(
      (acc, item) => acc + item.value,
      0,
    )
    const paymentBreakdown: PaymentMethodSlice[] = Object.entries(bucketTotals)
      .filter(([, entry]) => entry.value > 0)
      .map(([name, entry]) => ({
        name,
        value: entry.value,
        operations: entry.operations,
        percentage:
          paymentSum > 0 ? Math.round((entry.value / paymentSum) * 100) : 0,
        color: PAYMENT_COLORS[name] ?? "#64748B",
      }))

    const yofreTotal = yofreSales + yofreServiceToday
    const altaTotal = altaSales + altaServiceToday
    const allTotal = Math.max(1, yofreTotal + altaTotal)

    return {
      periodLabel: "Hoy (en tiempo real)",
      kpis: {
        totalRevenue,
        salesRevenue,
        serviceRevenue,
        revenueTrendPct: 12.4,
        estimatedProfit,
        cashBalance,
        profitMarginPct,
        profitTrendPct: 9.8,
        averageTicket,
        operationsCount,
        ticketTrendPct: 4.2,
        completedOrders,
        avgRepairHours,
        ordersTrendPct: 14.3,
      },
      revenueEvolution,
      paymentBreakdown,
      serviceStatusCounts: buildServiceStatuses(branchMultiplier, 1, orders, branchId),
      topProducts: buildTopProducts(branchMultiplier, 1),
      branchComparison: [
        {
          branchId: BRANCH_YOFRE_ID,
          branchName: branchNameById(BRANCH_YOFRE_ID, "Sucursal Yofre Norte"),
          salesRevenue: yofreSales,
          serviceRevenue: yofreServiceToday,
          totalRevenue: yofreTotal,
          ordersCompleted: 7,
          sharePercent: Math.round((yofreTotal / allTotal) * 100),
        },
        {
          branchId: BRANCH_ALTA_ID,
          branchName: branchNameById(BRANCH_ALTA_ID, "Sucursal Alta Córdoba"),
          salesRevenue: altaSales,
          serviceRevenue: altaServiceToday,
          totalRevenue: altaTotal,
          ordersCompleted: 5,
          sharePercent: Math.round((altaTotal / allTotal) * 100),
        },
      ],
    }
  }

  // --- RANGOS MULTI-DÍA ("7d", "month", "custom") ---
  const customDays = daysBetween(customRange.from, customRange.to)
  const rangeFactor =
    range === "7d" ? 6.4 : range === "month" ? 24.5 : Math.max(1.2, customDays * 0.85)

  const periodLabel =
    range === "7d"
      ? "Últimos 7 días"
      : range === "month"
        ? "Este mes"
        : customRange.from && customRange.to
          ? `${formatShortIsoDate(customRange.from)} al ${formatShortIsoDate(customRange.to)} (${customDays} días)`
          : "Rango personalizado"

  const baseSeries: RevenueSeriesPoint[] =
    range === "7d"
      ? [
          { label: "Lun", ventas: 980000, servicioTecnico: 310000 },
          { label: "Mar", ventas: 1120000, servicioTecnico: 365000 },
          { label: "Mié", ventas: 1050000, servicioTecnico: 340000 },
          { label: "Jue", ventas: 1340000, servicioTecnico: 410000 },
          { label: "Vie", ventas: 1590000, servicioTecnico: 475000 },
          { label: "Sáb", ventas: 1480000, servicioTecnico: 390000 },
          { label: "Dom", ventas: 495000, servicioTecnico: 145000 },
        ]
      : range === "month"
        ? [
            { label: "Sem 1", ventas: 6850000, servicioTecnico: 2120000 },
            { label: "Sem 2", ventas: 7420000, servicioTecnico: 2380000 },
            { label: "Sem 3", ventas: 8190000, servicioTecnico: 2640000 },
            { label: "Sem 4", ventas: 7940000, servicioTecnico: 2490000 },
          ]
        : [
            { label: "Tramo 1", ventas: Math.round(1150000 * (customDays / 5)), servicioTecnico: Math.round(350000 * (customDays / 5)) },
            { label: "Tramo 2", ventas: Math.round(1280000 * (customDays / 5)), servicioTecnico: Math.round(395000 * (customDays / 5)) },
            { label: "Tramo 3", ventas: Math.round(1190000 * (customDays / 5)), servicioTecnico: Math.round(370000 * (customDays / 5)) },
            { label: "Tramo 4", ventas: Math.round(1420000 * (customDays / 5)), servicioTecnico: Math.round(435000 * (customDays / 5)) },
            { label: "Tramo 5", ventas: Math.round(1360000 * (customDays / 5)), servicioTecnico: Math.round(415000 * (customDays / 5)) },
          ]

  const revenueEvolution = baseSeries.map((pt) => ({
    label: pt.label,
    ventas: Math.round(pt.ventas * branchMultiplier),
    servicioTecnico: Math.round(pt.servicioTecnico * branchMultiplier),
  }))

  const salesRevenue = revenueEvolution.reduce((acc, p) => acc + p.ventas, 0)
  const serviceRevenue = revenueEvolution.reduce(
    (acc, p) => acc + p.servicioTecnico,
    0,
  )
  const totalRevenue = salesRevenue + serviceRevenue
  const profitMarginPct = range === "month" ? 39 : 37
  const estimatedProfit = Math.round(totalRevenue * (profitMarginPct / 100))
  const cashBalance = Math.round(totalRevenue * 0.84)

  const operationsCount = Math.max(
    1,
    Math.round((range === "7d" ? 78 : range === "month" ? 312 : customDays * 11) * branchMultiplier),
  )
  const averageTicket = Math.round(totalRevenue / operationsCount)
  const completedOrders = Math.max(
    1,
    Math.round((range === "7d" ? 54 : range === "month" ? 218 : customDays * 7.5) * branchMultiplier),
  )
  const avgRepairHours =
    branchId === BRANCH_ALTA_ID ? 19.4 : branchId === BRANCH_YOFRE_ID ? 21.1 : 20.3

  const paymentRatios = [
    { name: "Efectivo", ratio: 0.31 },
    { name: "Tarjeta", ratio: 0.34 },
    { name: "Transferencia", ratio: 0.24 },
    { name: "Billeteras / Mixto", ratio: 0.11 },
  ]
  const paymentBreakdown: PaymentMethodSlice[] = paymentRatios.map((item) => ({
    name: item.name,
    value: Math.round(totalRevenue * item.ratio),
    percentage: Math.round(item.ratio * 100),
    operations: Math.max(1, Math.round(operationsCount * item.ratio)),
    color: PAYMENT_COLORS[item.name],
  }))

  const allSales = baseSeries.reduce((a, b) => a + b.ventas, 0)
  const allService = baseSeries.reduce((a, b) => a + b.servicioTecnico, 0)
  const yofreSales = Math.round(allSales * yofreWeight)
  const yofreService = Math.round(allService * 0.54)
  const altaSales = allSales - yofreSales
  const altaService = allService - yofreService
  const yofreTotal = yofreSales + yofreService
  const altaTotal = altaSales + altaService
  const combined = Math.max(1, yofreTotal + altaTotal)
  const allCompleted = Math.max(2, Math.round(completedOrders / branchMultiplier))

  return {
    periodLabel,
    kpis: {
      totalRevenue,
      salesRevenue,
      serviceRevenue,
      revenueTrendPct: range === "7d" ? 8.6 : range === "month" ? 15.2 : 6.4,
      estimatedProfit,
      cashBalance,
      profitMarginPct,
      profitTrendPct: range === "7d" ? 7.1 : range === "month" ? 11.8 : 5.2,
      averageTicket,
      operationsCount,
      ticketTrendPct: range === "7d" ? 3.5 : range === "month" ? 5.9 : 2.1,
      completedOrders,
      avgRepairHours,
      ordersTrendPct: range === "7d" ? 9.4 : range === "month" ? 13.6 : 4.8,
    },
    revenueEvolution,
    paymentBreakdown,
    serviceStatusCounts: buildServiceStatuses(branchMultiplier, rangeFactor),
    topProducts: buildTopProducts(branchMultiplier, rangeFactor),
    branchComparison: [
      {
        branchId: BRANCH_YOFRE_ID,
        branchName: branchNameById(BRANCH_YOFRE_ID, "Sucursal Yofre Norte"),
        salesRevenue: yofreSales,
        serviceRevenue: yofreService,
        totalRevenue: yofreTotal,
        ordersCompleted: Math.round(allCompleted * 0.56),
        sharePercent: Math.round((yofreTotal / combined) * 100),
      },
      {
        branchId: BRANCH_ALTA_ID,
        branchName: branchNameById(BRANCH_ALTA_ID, "Sucursal Alta Córdoba"),
        salesRevenue: altaSales,
        serviceRevenue: altaService,
        totalRevenue: altaTotal,
        ordersCompleted: allCompleted - Math.round(allCompleted * 0.56),
        sharePercent: Math.round((altaTotal / combined) * 100),
      },
    ],
  }
}

function buildServiceStatuses(
  branchMultiplier: number,
  rangeFactor: number,
  liveOrders: ServiceOrderRecord[] = [],
  branchId: string = "",
): ServiceStatusMetric[] {
  const completedFactor = Math.max(1, rangeFactor * 0.65)
  const scopedLive = liveOrders.filter(
    (o) =>
      !branchId ||
      (branchId === BRANCH_YOFRE_ID && o.branch === "Yofre Norte") ||
      (branchId === BRANCH_ALTA_ID && o.branch === "Alta Córdoba"),
  )
  const countLive = (status: string) =>
    scopedLive.filter((o) => o.status === status).length

  if (rangeFactor === 1 && scopedLive.length > 0) {
    return [
      {
        status: "Ingresado",
        count: countLive("Ingresado"),
        color: "#64748B",
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
      },
      {
        status: "En Diagnóstico",
        count: countLive("En Diagnóstico"),
        color: "#00559D",
        badgeClass: "bg-blue-50 text-[#00559D] border-blue-200",
      },
      {
        status: "En Reparación",
        count: countLive("En Reparación"),
        color: "#F56C00",
        badgeClass: "bg-orange-50 text-[#F56C00] border-orange-200",
      },
      {
        status: "Listo para Entrega",
        count: countLive("Listo para Entrega"),
        color: "#10B981",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      },
      {
        status: "Entregado",
        count: countLive("Entregado"),
        color: "#6366F1",
        badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
      },
      {
        status: "Sin Solución",
        count: countLive("Sin Solución"),
        color: "#E11D48",
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
      },
    ]
  }

  return [
    {
      status: "Ingresado",
      count: Math.max(1, Math.round(6 * branchMultiplier)),
      color: "#64748B",
      badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    },
    {
      status: "En Diagnóstico",
      count: Math.max(1, Math.round(8 * branchMultiplier)),
      color: "#00559D",
      badgeClass: "bg-blue-50 text-[#00559D] border-blue-200",
    },
    {
      status: "En Reparación",
      count: Math.max(1, Math.round(11 * branchMultiplier)),
      color: "#F56C00",
      badgeClass: "bg-orange-50 text-[#F56C00] border-orange-200",
    },
    {
      status: "Listo para Entrega",
      count: Math.max(1, Math.round(9 * branchMultiplier)),
      color: "#10B981",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      status: "Entregado",
      count: Math.max(1, Math.round(14 * branchMultiplier * completedFactor)),
      color: "#6366F1",
      badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    {
      status: "Sin Solución",
      count: Math.max(1, Math.round(2 * branchMultiplier * Math.min(3, completedFactor))),
      color: "#E11D48",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    },
  ]
}

function buildTopProducts(
  branchMultiplier: number,
  rangeFactor: number,
): TopProductMetric[] {
  const scale = branchMultiplier * Math.max(1, rangeFactor * 0.85)
  const items = [
    {
      id: "PRD-002",
      name: "Funda Silicona MagSafe iPhone 14",
      category: "Accesorios",
      baseUnits: 14,
      unitPrice: 15000,
    },
    {
      id: "PRD-005",
      name: "Vidrio Templado 9D Full Glue",
      category: "Accesorios",
      baseUnits: 22,
      unitPrice: 6500,
    },
    {
      id: "PRD-007",
      name: "Cargador Rápido Samsung 25W USB-C",
      category: "Accesorios",
      baseUnits: 11,
      unitPrice: 22000,
    },
    {
      id: "PRD-001",
      name: "Módulo Display iPhone 13 Pro OLED",
      category: "Repuestos",
      baseUnits: 5,
      unitPrice: 125000,
    },
    {
      id: "PRD-003",
      name: "Auriculares Bluetooth JBL Tune 510BT",
      category: "Audio",
      baseUnits: 6,
      unitPrice: 52000,
    },
  ]

  return items
    .map((item) => {
      const units = Math.max(1, Math.round(item.baseUnits * scale))
      return {
        id: item.id,
        name: item.name,
        category: item.category,
        units,
        revenue: units * item.unitPrice,
      }
    })
    .sort((a, b) => b.revenue - a.revenue)
}
