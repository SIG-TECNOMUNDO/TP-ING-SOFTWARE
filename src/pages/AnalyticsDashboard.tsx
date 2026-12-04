import React, { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Calendar, ArrowRight, MapPin } from "lucide-react"
import { Card, Input } from "../components/ui"
import { useAuth } from "../context/AuthContext"
import { useBranch } from "../context/BranchContext"
import { useTodaySales } from "../data/todaySalesStore"
import { useCashFlowStore } from "../data/cashFlowStore"
import { useOrdersStore } from "../data/ordersStore"
import {
  buildAnalyticsSnapshot,
  type AnalyticsDateRange,
} from "../data/analyticsData"
import {
  RevenueEvolutionChart,
  PaymentMethodsDonutChart,
} from "../components/AnalyticsCharts"

const DATE_RANGE_OPTIONS: { id: AnalyticsDateRange; label: string }[] = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7 días" },
  { id: "month", label: "Este mes" },
  { id: "custom", label: "Personalizado" },
]

const formatIsoDate = (daysAgo: number) => {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

const formatArs = (value: number) =>
  `$ ${Math.round(value).toLocaleString("es-AR")}`

const formatTrend = (value: number) =>
  `${value >= 0 ? "+" : ""}${value.toLocaleString("es-AR")}%`

export default function AnalyticsDashboard() {
  const { user } = useAuth()
  const { branches, branchId, setBranchId } = useBranch()
  const { todaySales } = useTodaySales()
  const { movements: cashMovements } = useCashFlowStore()
  const { orders } = useOrdersStore()

  const [dateRange, setDateRange] = useState<AnalyticsDateRange>("today")
  const [customFrom, setCustomFrom] = useState(() => formatIsoDate(14))
  const [customTo, setCustomTo] = useState(() => formatIsoDate(0))

  // TODO(API): Sustituir buildAnalyticsSnapshot por fetch a /api/dashboard/analytics
  const analytics = useMemo(
    () =>
      buildAnalyticsSnapshot({
        range: dateRange,
        customRange: { from: customFrom, to: customTo },
        branchId,
        branches,
        todaySales,
        cashMovements,
        orders,
      }),
    [
      dateRange,
      customFrom,
      customTo,
      branchId,
      branches,
      todaySales,
      cashMovements,
      orders,
    ],
  )

  const totalServiceStatusCount = useMemo(
    () =>
      analytics.serviceStatusCounts.reduce((acc, item) => acc + item.count, 0),
    [analytics.serviceStatusCounts],
  )

  const maxProductRevenue = useMemo(
    () => Math.max(1, ...analytics.topProducts.map((p) => p.revenue)),
    [analytics.topProducts],
  )

  const showBranchComparison = !branchId

  const kpiCards = [
    {
      label: "Facturación Total",
      value: formatArs(analytics.kpis.totalRevenue),
      trend: analytics.kpis.revenueTrendPct,
      secondary: `Ventas ${formatArs(analytics.kpis.salesRevenue)} · Taller ${formatArs(analytics.kpis.serviceRevenue)}`,
    },
    {
      label: "Balance de Caja / Ganancia Est.",
      value: formatArs(analytics.kpis.estimatedProfit),
      trend: analytics.kpis.profitTrendPct,
      secondary: `Caja neta ${formatArs(analytics.kpis.cashBalance)} · Margen ${analytics.kpis.profitMarginPct}%`,
    },
    {
      label: "Ticket Promedio",
      value: formatArs(analytics.kpis.averageTicket),
      trend: analytics.kpis.ticketTrendPct,
      secondary: `${analytics.kpis.operationsCount} comprobantes en el período`,
    },
    {
      label: "Órdenes Completadas",
      value: `${analytics.kpis.completedOrders} equipos`,
      trend: analytics.kpis.ordersTrendPct,
      secondary: `Tiempo prom. de reparación: ${analytics.kpis.avgRepairHours.toLocaleString("es-AR")} hs`,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header limpio: título + subtítulo a la izquierda, sucursal + período a la derecha */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-heading tracking-tight">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Resumen analítico · {analytics.periodLabel}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
          {/* Selector de Sucursal sincronizado bidireccionalmente con BranchContext */}
          <div className="inline-flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2 border border-slate-200/90 shadow-2xs">
            <MapPin className="w-3.5 h-3.5 text-[#F56C00] shrink-0" />
            {user?.branchId ? (
              <span className="text-xs font-semibold text-slate-800 truncate">
                {user.branchName || "Mi Sucursal"}
              </span>
            ) : (
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                aria-label="Filtrar Dashboard por sucursal"
                className="bg-transparent border-none focus:outline-none focus:ring-0 text-xs font-semibold text-slate-800 cursor-pointer pr-1 w-full sm:w-auto"
              >
                <option value="">Todas las sucursales</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div
            className="inline-flex flex-wrap sm:flex-nowrap rounded-2xl bg-white p-1 border border-slate-200/90 shadow-2xs w-full sm:w-auto"
            role="group"
            aria-label="Filtro de rango de fechas"
          >
            {DATE_RANGE_OPTIONS.map((opt) => {
              const active = dateRange === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDateRange(opt.id)}
                  className={`flex-1 sm:flex-initial px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#00559D] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Inputs de fecha personalizada */}
      {dateRange === "custom" && (
        <Card className="p-3.5 sm:p-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Calendar className="w-4 h-4 text-[#00559D] shrink-0" />
              <span>Rango personalizado</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full sm:w-auto">
              <label className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                <span className="shrink-0">Desde</span>
                <Input
                  type="date"
                  value={customFrom}
                  max={customTo}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="py-1.5 text-xs"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                <span className="shrink-0">Hasta</span>
                <Input
                  type="date"
                  value={customTo}
                  min={customFrom}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="py-1.5 text-xs"
                />
              </label>
            </div>
          </div>
        </Card>
      )}

      {/* FILA 1: 4 KPIs minimalistas de 3 niveles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {kpiCards.map((kpi) => {
          const isPositive = kpi.trend >= 0
          return (
            <Card
              key={kpi.label}
              className="p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-medium text-slate-500 truncate">
                  {kpi.label}
                </p>
                <span
                  className={`text-xs font-semibold shrink-0 ${
                    isPositive ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {formatTrend(kpi.trend)}
                </span>
              </div>

              <h2 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 font-heading font-mono tracking-tight mt-2 truncate">
                {kpi.value}
              </h2>

              <p className="text-xs text-slate-500 mt-2 truncate">
                {kpi.secondary}
              </p>
            </Card>
          )
        })}
      </div>

      {/* FILA 2: Gráficos Principales (2 columnas en Desktop) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        <Card className="xl:col-span-7 p-5 sm:p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-heading">
                Evolución de Ingresos
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Comparativa Ventas vs. Servicio Técnico
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F56C00]" />
                Ventas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#00559D]" />
                Servicio Técnico
              </span>
            </div>
          </div>

          <div className="flex-1 flex items-center mt-4 min-w-0">
            <RevenueEvolutionChart data={analytics.revenueEvolution} />
          </div>
        </Card>

        <Card className="xl:col-span-5 p-5 sm:p-6 flex flex-col">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-heading">
              Ingresos por Medio de Pago
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Distribución del total cobrado
            </p>
          </div>

          <div className="flex-1 flex items-center justify-center mt-4 min-w-0">
            <PaymentMethodsDonutChart
              data={analytics.paymentBreakdown}
              totalAmount={analytics.kpis.totalRevenue}
            />
          </div>
        </Card>
      </div>

      {/* FILA 3: Operativa Inferior */}
      <div
        className={`grid grid-cols-1 gap-5 sm:gap-6 ${
          showBranchComparison
            ? "lg:grid-cols-2 xl:grid-cols-3"
            : "lg:grid-cols-2"
        }`}
      >
        {/* 1. Estado actual del Servicio Técnico */}
        <Card className="p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-5">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 font-heading truncate">
                  Estado del Servicio Técnico
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {totalServiceStatusCount} órdenes en seguimiento
                </p>
              </div>
              <Link
                to="/servicio-tecnico"
                className="text-xs font-semibold text-[#00559D] hover:text-[#0B2B4C] inline-flex items-center gap-1 shrink-0"
              >
                Ver taller
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3.5">
              {analytics.serviceStatusCounts.map((item) => {
                const pct =
                  totalServiceStatusCount > 0
                    ? Math.round((item.count / totalServiceStatusCount) * 100)
                    : 0
                return (
                  <div key={item.status} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 font-medium text-slate-700">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.status}
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {item.count}{" "}
                        <span className="text-slate-400 font-normal">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, pct)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Card>

        {/* 2. Top 5 productos más vendidos */}
        <Card className="p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-5">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900 font-heading truncate">
                  Top 5 Productos Más Vendidos
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Por facturación y volumen de unidades
                </p>
              </div>
              <Link
                to="/inventario"
                className="text-xs font-semibold text-[#00559D] hover:text-[#0B2B4C] inline-flex items-center gap-1 shrink-0"
              >
                Inventario
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <ul className="divide-y divide-slate-100">
              {analytics.topProducts.map((product, index) => {
                const barWidth = Math.max(
                  10,
                  Math.round((product.revenue / maxProductRevenue) * 100),
                )
                return (
                  <li
                    key={product.id}
                    className="py-3 first:pt-0 last:pb-0 space-y-2"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-baseline gap-2.5 min-w-0">
                        <span className="text-xs font-bold text-slate-400 font-mono w-4 shrink-0">
                          {index + 1}.
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {product.category} · {product.units} un.
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-slate-900 font-mono shrink-0">
                        {formatArs(product.revenue)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: index === 0 ? "#F56C00" : "#00559D",
                        }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </Card>

        {/* 3. Comparativa por Sucursal (solo cuando está seleccionado "Todas las sucursales") */}
        {showBranchComparison && (
          <Card className="p-5 sm:p-6 flex flex-col justify-between lg:col-span-2 xl:col-span-1">
            <div>
              <div className="mb-5">
                <h2 className="text-base font-bold text-slate-900 font-heading truncate">
                  Rendimiento por Sucursal
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Comparativa Yofre Norte vs. Alta Córdoba
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {analytics.branchComparison.map((branch) => {
                  const salesPct =
                    branch.totalRevenue > 0
                      ? Math.round(
                          (branch.salesRevenue / branch.totalRevenue) * 100,
                        )
                      : 0
                  const servicePct = 100 - salesPct

                  return (
                    <div
                      key={branch.branchId}
                      className="py-4 first:pt-0 last:pb-0 space-y-2.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 font-heading truncate">
                            {branch.branchName}
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            {branch.ordersCompleted} órdenes completadas
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#00559D] shrink-0">
                          {branch.sharePercent}% del total
                        </span>
                      </div>

                      <p className="text-lg font-extrabold text-slate-900 font-mono">
                        {formatArs(branch.totalRevenue)}
                      </p>

                      {/* Barra apilada Ventas (#F56C00) vs Servicio Técnico (#00559D) */}
                      <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-100">
                        <div
                          className="h-full bg-[#F56C00] transition-all duration-300"
                          style={{ width: `${salesPct}%` }}
                          title={`Ventas: ${salesPct}%`}
                        />
                        <div
                          className="h-full bg-[#00559D] transition-all duration-300"
                          style={{ width: `${servicePct}%` }}
                          title={`Servicio Técnico: ${servicePct}%`}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          Ventas:{" "}
                          <strong className="font-mono text-slate-700">
                            {formatArs(branch.salesRevenue)}
                          </strong>
                        </span>
                        <span>
                          Taller:{" "}
                          <strong className="font-mono text-slate-700">
                            {formatArs(branch.serviceRevenue)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
