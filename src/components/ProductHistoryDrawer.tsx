import React, { useEffect } from "react"
import {
  X,
  History,
  ArrowLeftRight,
  Clock,
  User,
  MapPin,
} from "lucide-react"
import { Button } from "./ui"
import useBodyScrollLock from "../hooks/useBodyScrollLock"
import type {
  InventoryItem,
  StockMovement,
  StockMovementType,
} from "../data/inventoryStore"

const MOVEMENT_BADGE_STYLES: Record<StockMovementType, string> = {
  "Ingreso / Reposición": "bg-emerald-50 text-emerald-700 border-emerald-200",
  Venta: "bg-orange-50 text-[#F56C00] border-orange-200",
  "Transferencia Salida": "bg-amber-50 text-amber-800 border-amber-200",
  "Transferencia Entrada": "bg-blue-50 text-[#00559D] border-blue-200",
  Ajuste: "bg-slate-100 text-slate-700 border-slate-200",
  Anulación: "bg-purple-50 text-purple-700 border-purple-200",
}

const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))

export default function ProductHistoryDrawer({
  product,
  movements,
  onClose,
  onTransferClick,
}: {
  product: InventoryItem | null
  movements: StockMovement[]
  onClose: () => void
  onTransferClick: (productId: string) => void
}) {
  useBodyScrollLock(Boolean(product))

  useEffect(() => {
    if (!product) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [product, onClose])

  if (!product) return null

  const productMovements = movements.filter((m) => m.productId === product.id)

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-slate-900/50 backdrop-blur-xs animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md sm:max-w-lg bg-white text-slate-900 h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Drawer */}
        <div className="px-5 py-4 bg-[#0B2B4C] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-blue-200 text-2xs uppercase tracking-wider font-bold">
              <History className="w-3.5 h-3.5 text-[#F56C00]" />
              <span>Historial de Movimientos</span>
            </div>
            <h2
              id="history-drawer-title"
              className="text-base sm:text-lg font-bold font-heading truncate mt-1"
            >
              {product.name}
            </h2>
            <p className="text-xs text-blue-200/80 font-mono mt-0.5">
              {product.id} • {product.category}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar historial"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resumen rápido de stock actual + acceso a transferir */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-slate-200 font-semibold text-slate-700">
              Yofre:{" "}
              <strong className="font-mono text-slate-900">
                {product.stockYofre} un.
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-slate-200 font-semibold text-slate-700">
              Alta Cba:{" "}
              <strong className="font-mono text-slate-900">
                {product.stockAlta} un.
              </strong>
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            icon={ArrowLeftRight}
            onClick={() => {
              onClose()
              onTransferClick(product.id)
            }}
            className="py-1.5 px-3 text-xs font-semibold bg-white"
          >
            Transferir
          </Button>
        </div>

        {/* Listado cronológico de movimientos */}
        <div className="flex-1 overflow-y-auto p-5">
          {productMovements.length === 0 ? (
            <div className="py-14 text-center flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                <History className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                Sin movimientos registrados
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Los ingresos, ventas, transferencias y ajustes de este producto
                aparecerán aquí automáticamente.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {productMovements.map((mov) => {
                const isPositive = mov.quantity > 0
                return (
                  <li key={mov.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            MOVEMENT_BADGE_STYLES[mov.type]
                          }`}
                        >
                          {mov.type}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                          <Clock className="w-3 h-3" />
                          {formatDateTime(mov.date)}
                        </span>
                      </div>

                      <span
                        className={`text-sm font-extrabold font-mono shrink-0 ${
                          isPositive ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {isPositive ? `+${mov.quantity}` : mov.quantity} un.
                      </span>
                    </div>

                    <p className="text-xs font-medium text-slate-700 leading-relaxed">
                      {mov.reason}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#F56C00]" />
                        {mov.branch}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        {mov.user}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
