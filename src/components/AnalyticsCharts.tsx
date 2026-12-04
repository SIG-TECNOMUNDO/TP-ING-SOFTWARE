import React from "react"
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import type {
  PaymentMethodSlice,
  RevenueSeriesPoint,
} from "../data/analyticsData"

const formatCurrency = (value: number) =>
  `$ ${Math.round(value).toLocaleString("es-AR")}`

const formatCompactAxis = (value: number) => {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000
    return `$${millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1)}M`
  }
  if (value >= 1_000) {
    return `$${Math.round(value / 1_000)}k`
  }
  return `$${value}`
}

interface CustomTooltipPayloadItem {
  name?: string
  value?: number
  color?: string
  dataKey?: string
  payload?: Record<string, unknown>
}

interface CustomTooltipProps {
  active?: boolean
  payload?: CustomTooltipPayloadItem[]
  label?: string
}

function RevenueTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const ventas = Number(
    payload.find((entry) => entry.dataKey === "ventas")?.value ?? 0,
  )
  const servicio = Number(
    payload.find((entry) => entry.dataKey === "servicioTecnico")?.value ?? 0,
  )
  const total = ventas + servicio

  return (
    <div className="rounded-2xl bg-white/98 border border-slate-200 shadow-xl px-3.5 py-2.5 text-xs min-w-[185px]">
      <p className="font-bold text-slate-900 font-heading pb-1.5 mb-1.5 border-b border-slate-100">
        {label}
      </p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F56C00] shrink-0" />
            Ventas
          </span>
          <span className="font-mono font-bold text-slate-900">
            {formatCurrency(ventas)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00559D] shrink-0" />
            Serv. Técnico
          </span>
          <span className="font-mono font-bold text-slate-900">
            {formatCurrency(servicio)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1.5 mt-1 border-t border-slate-100">
          <span className="text-slate-500 font-semibold">Total</span>
          <span className="font-mono font-extrabold text-[#0B2B4C]">
            {formatCurrency(total)}
          </span>
        </div>
      </div>
    </div>
  )
}

function PaymentTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0]?.payload as PaymentMethodSlice | undefined
  if (!item) return null

  return (
    <div className="rounded-2xl bg-white/98 border border-slate-200 shadow-xl px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-2 font-bold text-slate-900 font-heading">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: item.color }}
        />
        {item.name}
      </div>
      <p className="font-mono font-extrabold text-slate-900 text-sm mt-1">
        {formatCurrency(item.value)}
      </p>
      <p className="text-2xs text-slate-500 mt-0.5">
        {item.percentage}% del total • {item.operations} operac.
      </p>
    </div>
  )
}

export function RevenueEvolutionChart({
  data,
}: {
  data: RevenueSeriesPoint[]
}) {
  return (
    <div className="w-full min-w-0 h-[250px] sm:h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
        >
          <defs>
            <linearGradient id="gradVentas" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F56C00" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#F56C00" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="gradServicio" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00559D" stopOpacity={0.26} />
              <stop offset="95%" stopColor="#00559D" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#e2e8f0"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
            dy={8}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={formatCompactAxis}
            tick={{ fill: "#64748b", fontSize: 11 }}
            width={56}
          />
          <Tooltip
            content={<RevenueTooltip />}
            cursor={{ stroke: "#94a3b8", strokeWidth: 1, strokeDasharray: "4 4" }}
          />
          <Area
            type="monotone"
            dataKey="ventas"
            name="Ventas"
            stroke="#F56C00"
            strokeWidth={2.5}
            fill="url(#gradVentas)"
            activeDot={{ r: 5, fill: "#F56C00", stroke: "#fff", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="servicioTecnico"
            name="Servicio Técnico"
            stroke="#00559D"
            strokeWidth={2.5}
            fill="url(#gradServicio)"
            activeDot={{ r: 5, fill: "#00559D", stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function PaymentMethodsDonutChart({
  data,
  totalAmount,
}: {
  data: PaymentMethodSlice[]
  totalAmount: number
}) {
  return (
    <div className="w-full flex flex-col sm:flex-row xl:flex-row items-center gap-5 sm:gap-6">
      <div className="relative w-[220px] sm:w-[230px] xl:w-[220px] 2xl:w-[240px] h-[220px] sm:h-[230px] xl:h-[220px] 2xl:h-[240px] shrink-0 min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="90%"
              paddingAngle={3}
              cornerRadius={6}
              stroke="none"
            >
              {data.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip content={<PaymentTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Total centrado en la dona */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
            Total
          </span>
          <span className="text-base sm:text-lg font-extrabold text-slate-900 font-mono leading-tight mt-0.5">
            {formatCompactAxis(totalAmount)}
          </span>
        </div>
      </div>

      {/* Leyenda minimalista sin cajas individuales */}
      <ul className="w-full flex-1 divide-y divide-slate-100 min-w-0">
        {data.map((slice) => (
          <li
            key={slice.name}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: slice.color }}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">
                  {slice.name}
                </p>
                <p className="text-[11px] text-slate-400">
                  {slice.operations} operac.
                </p>
              </div>
            </div>
            <div className="flex items-baseline gap-2.5 text-right shrink-0">
              <span className="text-xs font-bold text-slate-900 font-mono">
                {formatCurrency(slice.value)}
              </span>
              <span className="text-[11px] font-semibold text-slate-400 w-9 text-right">
                {slice.percentage}%
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default RevenueEvolutionChart
