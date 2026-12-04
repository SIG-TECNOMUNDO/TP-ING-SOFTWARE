import React, { useState } from "react"
import {
  Card,
  Badge,
  Button,
  Input,
  Label,
  Select,
  TableScrollContainer,
  TablePagination,
} from "../components/ui"
import Modal from "../components/Modal"
import {
  Plus,
  Receipt,
  Clock,
  User,
  CreditCard,
  TrendingUp,
  ShoppingBag,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Eye,
  Printer,
  Ban,
  AlertCircle,
  CheckCircle2,
  MapPin,
} from "lucide-react"
import WarrantyLookup from "../components/WarrantyLookup"
import RegisterSaleModal, {
  RegisterSaleForm,
  SaleRecord,
} from "../components/RegisterSaleModal"
import { useAuth } from "../context/AuthContext"
import { hasActionPermission } from "../auth/permissions"
import {
  useSalesStore,
  type ManagedSaleRecord,
} from "../data/salesStore"
import { printSaleTicket } from "../utils/printDocument"

function matchesPaymentMethod(paymentSummary: string, filter: string): boolean {
  if (filter === "Todos") return true
  const lower = paymentSummary.toLowerCase()
  if (filter === "Pago Mixto") return lower.includes("mixto")
  if (filter === "Efectivo")
    return lower.includes("efectivo") && !lower.includes("mixto")
  if (filter === "Tarjeta")
    return (
      (lower.includes("tarjeta") ||
        lower.includes("crédito") ||
        lower.includes("débito")) &&
      !lower.includes("mixto")
    )
  if (filter === "Transferencia")
    return lower.includes("transferencia") && !lower.includes("mixto")
  return true
}

export default function Sales() {
  const { user } = useAuth()
  const canVoidSale = hasActionPermission(user?.role, "sales:create")
  const { sales: salesHistory, registerSale, voidSale } = useSalesStore()

  const [modalOpen, setModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [paymentFilter, setPaymentFilter] = useState("Todos")
  const [sellerFilter, setSellerFilter] = useState("Todos")
  const [branchFilter, setBranchFilter] = useState("Todas")
  const [statusFilter, setStatusFilter] = useState("Todos")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

  // Modales de Detalle y Anulación
  const [detailSale, setDetailSale] = useState<ManagedSaleRecord | null>(null)
  const [voidTargetSale, setVoidTargetSale] =
    useState<ManagedSaleRecord | null>(null)
  const [voidReason, setVoidReason] = useState("")
  const [voidError, setVoidError] = useState<string | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const triggerToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage(null), 4500)
  }

  const handleSaleRegistered = (newSale: SaleRecord) => {
    registerSale(newSale)
    setCurrentPage(1)
  }

  const openVoidModal = (sale: ManagedSaleRecord) => {
    setVoidTargetSale(sale)
    setVoidReason("")
    setVoidError(null)
  }

  const handleConfirmVoid = (e: React.FormEvent) => {
    e.preventDefault()
    if (!voidTargetSale) return
    setVoidError(null)

    const result = voidSale({
      saleId: voidTargetSale.id,
      reason: voidReason,
      userName: user?.name || "Operador",
    })

    if (!result.ok) {
      setVoidError(result.error)
      return
    }

    triggerToast(
      `Venta ${result.sale.id} anulada. Se restituyó el stock en ${result.sale.branch} y se registró la reversa de $ ${result.sale.total.toLocaleString("es-AR")} en Caja.`,
    )
    setVoidTargetSale(null)
    if (detailSale?.id === result.sale.id) {
      setDetailSale(result.sale)
    }
  }

  const sellerOptions = Array.from(
    new Set(salesHistory.map((s) => s.seller)),
  ).sort()

  const activeAdvancedFiltersCount = [
    Boolean(dateFrom),
    Boolean(dateTo),
    paymentFilter !== "Todos",
    sellerFilter !== "Todos",
    branchFilter !== "Todas",
    statusFilter !== "Todos",
  ].filter(Boolean).length

  const hasAnyFilter =
    searchQuery.trim().length > 0 || activeAdvancedFiltersCount > 0

  const resetFilters = () => {
    setSearchQuery("")
    setDateFrom("")
    setDateTo("")
    setPaymentFilter("Todos")
    setSellerFilter("Todos")
    setBranchFilter("Todas")
    setStatusFilter("Todos")
    setCurrentPage(1)
  }

  const filteredSales = salesHistory.filter((sale) => {
    const q = searchQuery.trim().toLowerCase()
    const itemsText = sale.items.map((i) => i.name).join(" ").toLowerCase()
    const imeisText = sale.items
      .flatMap((i) => i.imeis ?? [])
      .join(" ")
      .toLowerCase()
    const matchesSearch =
      !q ||
      sale.id.toLowerCase().includes(q) ||
      itemsText.includes(q) ||
      imeisText.includes(q) ||
      (sale.client?.toLowerCase().includes(q) ?? false) ||
      sale.seller.toLowerCase().includes(q)

    const matchesFrom = !dateFrom || sale.isoDate >= dateFrom
    const matchesTo = !dateTo || sale.isoDate <= dateTo
    const matchesPayment = matchesPaymentMethod(
      sale.paymentSummary,
      paymentFilter,
    )
    const matchesSeller =
      sellerFilter === "Todos" || sale.seller === sellerFilter
    const matchesBranch =
      branchFilter === "Todas" || sale.branch === branchFilter
    const matchesStatus =
      statusFilter === "Todos" || sale.status === statusFilter

    return (
      matchesSearch &&
      matchesFrom &&
      matchesTo &&
      matchesPayment &&
      matchesSeller &&
      matchesBranch &&
      matchesStatus
    )
  })

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedSales = filteredSales.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const sessionTotal = salesHistory
    .filter((s) => s.status !== "Anulada")
    .reduce((acc, s) => acc + s.total, 0)

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 shadow-lg animate-fadeIn max-w-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Encabezado con recuadro "Facturado en turno" de la misma altura y proporción compacta que "+ Registrar Venta" */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-heading tracking-tight">
            Módulo de Ventas
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Terminal de facturación rápida con lector de código de barras y cobro
            multimétodo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="inline-flex items-center gap-2 min-h-10 flex-1 sm:flex-initial justify-between sm:justify-start bg-white px-3.5 py-2 rounded-xl border border-slate-200/90 shadow-2xs">
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-2xs uppercase tracking-wider font-bold text-slate-400">
              Facturado en turno:
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-900 font-mono">
              $ {sessionTotal.toLocaleString("es-AR")}
            </span>
          </div>

          <Button
            variant="secondary"
            onClick={() => setModalOpen(true)}
            className="w-full sm:w-auto h-10 py-0 px-4 text-xs sm:text-sm font-bold shadow-md hover:shadow-lg"
          >
            <Plus className="w-4 h-4 mr-1.5 stroke-[2.5]" />
            Registrar Venta
          </Button>
        </div>
      </div>

      {/* Formulario Principal de Punto de Venta integrado en la vista */}
      <RegisterSaleForm onSaleRegistered={handleSaleRegistered} />

      {/* Validación de garantía por IMEI */}
      <WarrantyLookup />

      {/* Historial de Operaciones Recientes del Turno */}
      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 text-primary border border-blue-200/50">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  Últimas Ventas Registradas
                </h2>
                <p className="text-2xs text-slate-400">
                  Comprobantes emitidos, reimpresión y anulación controlada
                </p>
              </div>
            </div>
            <Badge variant="blue">{filteredSales.length} operaciones</Badge>
          </div>

          {/* Barra compacta de búsqueda + botón Filtros colapsable */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </div>
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Buscar por comprobante, artículo, cliente o IMEI..."
                className="pl-9 py-2 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFiltersOpen((prev) => !prev)}
                className={`py-2 px-3.5 text-xs font-semibold shrink-0 ${
                  filtersOpen || activeAdvancedFiltersCount > 0
                    ? "border-[#00559D]/40 bg-blue-50/70 text-[#00559D]"
                    : "bg-white"
                }`}
                aria-expanded={filtersOpen}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
                Filtros
                {activeAdvancedFiltersCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-[#00559D] text-white text-[10px] font-bold">
                    {activeAdvancedFiltersCount}
                  </span>
                )}
              </Button>

              {hasAnyFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={resetFilters}
                  className="py-2 px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  Limpiar filtros
                </Button>
              )}
            </div>
          </div>

          {filtersOpen && (
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 animate-fadeIn">
              <div className="min-w-0">
                <Label htmlFor="sales-from">Desde</Label>
                <Input
                  id="sales-from"
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => {
                    setDateFrom(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                />
              </div>

              <div className="min-w-0">
                <Label htmlFor="sales-to">Hasta</Label>
                <Input
                  id="sales-to"
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => {
                    setDateTo(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                />
              </div>

              <div className="min-w-0">
                <Label htmlFor="sales-payment">Método de pago</Label>
                <Select
                  id="sales-payment"
                  value={paymentFilter}
                  onChange={(e) => {
                    setPaymentFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todos">Todos</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Pago Mixto">Pago Mixto</option>
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="sales-seller">Vendedor</Label>
                <Select
                  id="sales-seller"
                  value={sellerFilter}
                  onChange={(e) => {
                    setSellerFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todos">Todos</option>
                  {sellerOptions.map((seller) => (
                    <option key={seller} value={seller}>
                      {seller}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="sales-branch">Sucursal</Label>
                <Select
                  id="sales-branch"
                  value={branchFilter}
                  onChange={(e) => {
                    setBranchFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todas">Todas las sucursales</option>
                  <option value="Yofre Norte">Yofre Norte</option>
                  <option value="Alta Córdoba">Alta Córdoba</option>
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="sales-status">Estado</Label>
                <Select
                  id="sales-status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todos">Todos</option>
                  <option value="Completada">Completada</option>
                  <option value="Anulada">Anulada</option>
                </Select>
              </div>
            </div>
          )}
        </div>

        <TableScrollContainer>
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/80">
              <tr>
                <th className="px-4 sm:px-5 py-3 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Operación / Estado
                </th>
                <th className="px-4 sm:px-5 py-3 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Artículos
                </th>
                <th className="px-4 sm:px-5 py-3 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Vendedor / Sucursal
                </th>
                <th className="px-4 sm:px-5 py-3 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Método de Pago
                </th>
                <th className="px-4 sm:px-5 py-3 text-right text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Total Cobrado
                </th>
                <th className="px-4 sm:px-5 py-3 text-right text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {paginatedSales.map((sale) => {
                const isVoided = sale.status === "Anulada"
                return (
                  <tr
                    key={sale.id}
                    className={`transition-colors ${
                      isVoided
                        ? "bg-rose-50/25 hover:bg-rose-50/40"
                        : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isVoided
                              ? "text-slate-400 line-through"
                              : "text-primary"
                          }`}
                        >
                          {sale.id}
                        </span>
                        <Badge variant={isVoided ? "red" : "green"}>
                          {sale.status}
                        </Badge>
                      </div>
                      <span className="flex items-center gap-1 text-2xs text-slate-400 mt-1">
                        <Clock className="w-3 h-3" />
                        {sale.date} · {sale.time}
                      </span>
                    </td>

                    <td className="px-4 sm:px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <ShoppingBag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span
                          className={`text-xs font-semibold ${
                            isVoided
                              ? "text-slate-500 line-through"
                              : "text-slate-800"
                          }`}
                        >
                          {sale.items
                            .map((i) => `${i.quantity}x ${i.name}`)
                            .join(", ")}
                        </span>
                      </div>
                      {sale.items.some((i) => i.imeis?.length) && (
                        <span className="block mt-1 text-2xs font-mono text-slate-500">
                          IMEI:{" "}
                          {sale.items.flatMap((i) => i.imeis ?? []).join(", ")}
                        </span>
                      )}
                      {sale.client && (
                        <span className="block text-2xs text-slate-400">
                          Cliente: {sale.client}
                        </span>
                      )}
                      {isVoided && sale.voidReason && (
                        <span className="block mt-1 text-2xs font-semibold text-rose-600">
                          Motivo: {sale.voidReason}
                        </span>
                      )}
                    </td>

                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                      <span className="flex items-center gap-1 text-xs font-medium text-slate-700">
                        <User className="w-3 h-3 text-slate-400" />
                        {sale.seller}
                      </span>
                      <span className="flex items-center gap-1 text-2xs text-slate-400 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#F56C00]" />
                        {sale.branch}
                      </span>
                    </td>

                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-2xs font-semibold bg-slate-100 text-slate-700">
                        <CreditCard className="w-3 h-3 text-primary" />
                        {sale.paymentSummary}
                      </span>
                    </td>

                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap text-right">
                      <span
                        className={`text-xs font-extrabold font-heading font-mono ${
                          isVoided
                            ? "text-rose-500 line-through"
                            : "text-slate-900"
                        }`}
                      >
                        $ {sale.total.toLocaleString("es-AR")}
                      </span>
                      {sale.discountAmount > 0 && !isVoided && (
                        <span className="block text-3xs font-semibold text-emerald-600">
                          Desc: -$ {sale.discountAmount.toLocaleString("es-AR")}
                        </span>
                      )}
                    </td>

                    <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailSale(sale)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#00559D] hover:bg-blue-50 transition-colors cursor-pointer"
                          title="Ver detalle"
                          aria-label={`Ver detalle de ${sale.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => printSaleTicket(sale)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Reimprimir comprobante"
                          aria-label={`Reimprimir comprobante ${sale.id}`}
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {!isVoided && canVoidSale && (
                          <button
                            type="button"
                            onClick={() => openVoidModal(sale)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Anular venta"
                            aria-label={`Anular venta ${sale.id}`}
                          >
                            <Ban className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}

              {paginatedSales.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    No se encontraron ventas para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableScrollContainer>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredSales.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="ventas"
        />
      </Card>

      {/* Modal "+ Registrar Venta" */}
      <RegisterSaleModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaleRegistered={handleSaleRegistered}
      />

      {/* Modal Ver Detalle de Venta */}
      {detailSale && (
        <Modal
          title={`Detalle de Venta — ${detailSale.id}`}
          onClose={() => setDetailSale(null)}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="text-xs text-slate-500">
                <strong className="text-slate-800">{detailSale.date}</strong> ·{" "}
                {detailSale.time} hs · {detailSale.branch}
              </div>
              <Badge
                variant={detailSale.status === "Anulada" ? "red" : "green"}
              >
                {detailSale.status}
              </Badge>
            </div>

            {detailSale.status === "Anulada" && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-0.5">
                <p className="font-bold">Venta Anulada</p>
                <p>Motivo: {detailSale.voidReason || "Sin especificar"}</p>
                {detailSale.voidedAt && (
                  <p className="text-2xs text-rose-600">
                    Anulada el {detailSale.voidedAt} por {detailSale.voidedBy}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="block text-3xs uppercase font-bold text-slate-400">
                  Vendedor
                </span>
                <span className="font-semibold text-slate-800">
                  {detailSale.seller}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="block text-3xs uppercase font-bold text-slate-400">
                  Cliente
                </span>
                <span className="font-semibold text-slate-800">
                  {detailSale.client || "Consumidor Final"}
                </span>
              </div>
            </div>

            <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200/70 text-2xs font-bold uppercase tracking-wider text-slate-500">
                Artículos ({detailSale.items.length})
              </div>
              <ul className="divide-y divide-slate-100">
                {detailSale.items.map((item) => (
                  <li
                    key={`${detailSale.id}-${item.id}`}
                    className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">
                        {item.quantity}x {item.name}
                      </p>
                      <p className="text-2xs text-slate-400 font-mono">
                        Unit.: $ {item.price.toLocaleString("es-AR")}
                      </p>
                      {item.imeis && item.imeis.length > 0 && (
                        <p className="text-2xs font-mono text-[#00559D] mt-0.5">
                          IMEI: {item.imeis.join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="font-mono font-bold text-slate-900 shrink-0">
                      $ {(item.price * item.quantity).toLocaleString("es-AR")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Medio de pago</span>
                <strong className="text-slate-800">
                  {detailSale.paymentSummary}
                </strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-semibold">
                  $ {detailSale.subtotal.toLocaleString("es-AR")}
                </span>
              </div>
              {detailSale.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Descuento</span>
                  <span className="font-mono font-semibold">
                    - $ {detailSale.discountAmount.toLocaleString("es-AR")}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-900 uppercase">Total</span>
                <span className="text-lg font-extrabold font-mono text-[#00559D]">
                  $ {detailSale.total.toLocaleString("es-AR")}
                </span>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-between gap-2 pt-2 border-t border-slate-100">
              {detailSale.status === "Completada" && canVoidSale ? (
                <Button
                  type="button"
                  variant="danger"
                  icon={Ban}
                  onClick={() => openVoidModal(detailSale)}
                  className="w-full sm:w-auto text-xs"
                >
                  Anular Venta
                </Button>
              ) : (
                <span />
              )}

              <div className="flex flex-col-reverse sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDetailSale(null)}
                  className="w-full sm:w-auto"
                >
                  Cerrar
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  icon={Printer}
                  onClick={() => printSaleTicket(detailSale)}
                  className="w-full sm:w-auto font-bold"
                >
                  Reimprimir Comprobante
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Confirmar Anulación de Venta */}
      {voidTargetSale && (
        <Modal
          title={`Anular Venta — ${voidTargetSale.id}`}
          onClose={() => setVoidTargetSale(null)}
        >
          <form onSubmit={handleConfirmVoid} className="space-y-4">
            {voidError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700 font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{voidError}</span>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 text-xs text-rose-900 space-y-1">
              <p className="font-bold">
                Esta acción anulará el comprobante por $
                {voidTargetSale.total.toLocaleString("es-AR")} ({voidTargetSale.branch})
              </p>
              <p className="text-rose-800/90">
                Se restituirá automáticamente el stock de los artículos vendidos
                en Inventario (con movimiento de <strong>Anulación</strong>) y
                se registrará el egreso/reversa en <strong>Caja</strong>.
              </p>
            </div>

            <div>
              <Label htmlFor="void-reason">Motivo de anulación *</Label>
              <textarea
                id="void-reason"
                required
                rows={3}
                autoFocus
                value={voidReason}
                onChange={(e) => {
                  setVoidReason(e.target.value)
                  setVoidError(null)
                }}
                placeholder="Ej. Error de cobro, devolución del cliente, cambio de equipo..."
                className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVoidTargetSale(null)}
                className="w-full sm:w-auto"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="danger"
                icon={Ban}
                className="w-full sm:w-auto font-bold"
              >
                Confirmar Anulación
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
