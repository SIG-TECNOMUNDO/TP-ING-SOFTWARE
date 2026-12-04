import React, { useState } from "react"
import {
  Card,
  Button,
  Input,
  Label,
  Select,
  TableScrollContainer,
  TablePagination,
} from "../components/ui"
import Modal from "../components/Modal"
import {
  Search,
  Plus,
  Eye,
  Clock,
  CheckCircle2,
  X,
  SlidersHorizontal,
  RotateCcw,
  CreditCard,
  ShieldCheck,
} from "lucide-react"
import { Link } from "react-router-dom"
import WarrantyLookup from "../components/WarrantyLookup"
import DeliverOrderModal, {
  type DeliveryPaymentMethod,
} from "../components/DeliverOrderModal"
import { useAuth } from "../context/AuthContext"
import { hasActionPermission } from "../auth/permissions"
import {
  TECHNICIANS_BY_BRANCH,
  useOrdersStore,
  type ServiceOrderRecord,
} from "../data/ordersStore"

const STATUS_OPTIONS = [
  "Ingresado",
  "En Diagnóstico",
  "En Reparación",
  "Listo para Entrega",
  "Sin Solución",
  "Entregado",
] as const

const STATUS_TABS: {
  id: string
  label: string
  dotColor?: string
  activeClass: string
  countActiveClass: string
}[] = [
  {
    id: "Todos",
    label: "Todas",
    activeClass: "bg-[#00559D] text-white border-[#00559D] shadow-2xs",
    countActiveClass: "bg-white/20 text-white",
  },
  {
    id: "Ingresado",
    label: "Ingresado",
    dotColor: "bg-slate-400",
    activeClass: "bg-slate-800 text-white border-slate-800 shadow-2xs",
    countActiveClass: "bg-white/20 text-white",
  },
  {
    id: "En Diagnóstico",
    label: "En Diagnóstico",
    dotColor: "bg-[#00559D]",
    activeClass: "bg-[#00559D] text-white border-[#00559D] shadow-2xs",
    countActiveClass: "bg-white/20 text-white",
  },
  {
    id: "En Reparación",
    label: "En Reparación",
    dotColor: "bg-[#F56C00]",
    activeClass: "bg-[#F56C00] text-white border-[#F56C00] shadow-2xs",
    countActiveClass: "bg-white/20 text-white",
  },
  {
    id: "Listo para Entrega",
    label: "Listos para Entrega",
    dotColor: "bg-emerald-500",
    activeClass: "bg-emerald-600 text-white border-emerald-600 shadow-2xs",
    countActiveClass: "bg-white/20 text-white",
  },
  {
    id: "Sin Solución",
    label: "Sin Solución",
    dotColor: "bg-rose-500",
    activeClass: "bg-rose-600 text-white border-rose-600 shadow-2xs",
    countActiveClass: "bg-white/20 text-white",
  },
  {
    id: "Entregado",
    label: "Entregado",
    dotColor: "bg-purple-500",
    activeClass: "bg-purple-600 text-white border-purple-600 shadow-2xs",
    countActiveClass: "bg-white/20 text-white",
  },
]

const getStatusSelectStyle = (status: string) => {
  switch (status) {
    case "Ingresado":
      return "bg-slate-100 text-slate-700 border-slate-200"
    case "En Diagnóstico":
      return "bg-blue-50 text-blue-700 border-blue-200"
    case "En Reparación":
      return "bg-orange-50 text-orange-700 border-orange-200"
    case "Listo para Entrega":
      return "bg-emerald-50 text-emerald-700 border-emerald-200"
    case "Sin Solución":
      return "bg-rose-50 text-rose-700 border-rose-200"
    case "Entregado":
      return "bg-purple-50 text-purple-700 border-purple-200"
    default:
      return "bg-slate-100 text-slate-700 border-slate-200"
  }
}

export default function ServiceList() {
  const { user } = useAuth()
  const canCreateOrder = hasActionPermission(user?.role, "orders:create")
  const { orders, updateStatus, assignTechnician, deliverAndCharge } =
    useOrdersStore()

  const [warrantyModalOpen, setWarrantyModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("Todos")
  const [branchFilter, setBranchFilter] = useState("Todas")
  const [technicianFilter, setTechnicianFilter] = useState("Todos")
  const [deviceTypeFilter, setDeviceTypeFilter] = useState("Todos")
  const [brandFilter, setBrandFilter] = useState("Todas")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [onlyOverdue, setOnlyOverdue] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [deliveringOrder, setDeliveringOrder] =
    useState<ServiceOrderRecord | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 4000)
  }

  const handleQuickStatusChange = (
    order: ServiceOrderRecord,
    newStatus: string,
  ) => {
    if (newStatus === "Entregado" && order.status !== "Entregado") {
      setDeliveringOrder(order)
      return
    }
    updateStatus(order.id, newStatus, user?.name || "Operador")
    showToast(`Orden OT-${order.id} actualizada a "${newStatus}"`)
  }

  const handleQuickTechnicianChange = (orderId: string, technician: string) => {
    assignTechnician(orderId, technician, user?.name || "Operador")
    showToast(`Orden OT-${orderId} asignada a "${technician}"`)
  }

  const handleConfirmDelivery = (payload: {
    orderId: string
    amount: number
    paymentMethod: DeliveryPaymentMethod
    note: string
  }) => {
    deliverAndCharge({
      ...payload,
      userName: user?.name || "Operador",
    })
    showToast(
      `OT-${payload.orderId} entregada · Ingreso de $ ${payload.amount.toLocaleString("es-AR")} (${payload.paymentMethod}) registrado en Caja.`,
    )
  }

  const technicianOptions = Array.from(
    new Set(orders.map((o) => o.technician)),
  ).sort()
  const brandOptions = Array.from(new Set(orders.map((o) => o.brand))).sort()
  const overdueCount = orders.filter(
    (o) =>
      o.isOverdue && o.status !== "Entregado" && o.status !== "Sin Solución",
  ).length

  const statusCount = (tabId: string) =>
    tabId === "Todos"
      ? orders.length
      : orders.filter((o) => o.status === tabId).length

  const activeAdvancedFiltersCount = [
    branchFilter !== "Todas",
    technicianFilter !== "Todos",
    deviceTypeFilter !== "Todos",
    brandFilter !== "Todas",
    Boolean(dateFrom),
    Boolean(dateTo),
  ].filter(Boolean).length

  const hasAnyFilter =
    searchQuery.trim().length > 0 ||
    statusFilter !== "Todos" ||
    onlyOverdue ||
    activeAdvancedFiltersCount > 0

  const resetAllFilters = () => {
    setSearchQuery("")
    setStatusFilter("Todos")
    setBranchFilter("Todas")
    setTechnicianFilter("Todos")
    setDeviceTypeFilter("Todos")
    setBrandFilter("Todas")
    setDateFrom("")
    setDateTo("")
    setOnlyOverdue(false)
    setCurrentPage(1)
  }

  const filteredOrders = orders.filter((order) => {
    const q = searchQuery.trim().toLowerCase()
    const cleanDni = order.dni.replace(/\./g, "")
    const cleanQ = q.replace(/\./g, "")
    const matchesQuery =
      !q ||
      order.client.toLowerCase().includes(q) ||
      order.dni.toLowerCase().includes(q) ||
      cleanDni.includes(cleanQ) ||
      order.id.toLowerCase().includes(q) ||
      `ot-${order.id}`.includes(q) ||
      order.device.toLowerCase().includes(q) ||
      order.technician.toLowerCase().includes(q)

    const matchesStatus =
      statusFilter === "Todos" || order.status === statusFilter
    const matchesBranch =
      branchFilter === "Todas" || order.branch === branchFilter
    const matchesTechnician =
      technicianFilter === "Todos" || order.technician === technicianFilter
    const matchesDeviceType =
      deviceTypeFilter === "Todos" || order.deviceType === deviceTypeFilter
    const matchesBrand = brandFilter === "Todas" || order.brand === brandFilter
    const matchesFrom = !dateFrom || order.createdDate >= dateFrom
    const matchesTo = !dateTo || order.createdDate <= dateTo
    const isActuallyOverdue =
      order.isOverdue &&
      order.status !== "Entregado" &&
      order.status !== "Sin Solución"
    const matchesOverdue = !onlyOverdue || isActuallyOverdue

    return (
      matchesQuery &&
      matchesStatus &&
      matchesBranch &&
      matchesTechnician &&
      matchesDeviceType &&
      matchesBrand &&
      matchesFrom &&
      matchesTo &&
      matchesOverdue
    )
  })

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  return (
    <div className="space-y-5">
      {/* Toast flotante de actualización rápida */}
      {toastMessage && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 shadow-lg animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Encabezado limpio con Consultar Garantía + Nueva Orden */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-heading tracking-tight">
            Servicio Técnico
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Seguimiento de órdenes de trabajo, diagnóstico y cambio rápido de
            estado
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => setWarrantyModalOpen(true)}
            className="w-full sm:w-auto bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50 py-2.5 px-4 font-semibold"
          >
            <ShieldCheck className="w-4 h-4 mr-1.5 text-emerald-600 shrink-0" />
            Consultar Garantía
          </Button>

          {canCreateOrder && (
            <Link to="/servicio-tecnico/nueva" className="w-full sm:w-auto">
              <Button
                icon={Plus}
                className="w-full sm:w-auto shadow-md py-2.5 px-4 font-bold"
              >
                Nueva Orden
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Tarjeta principal unificada: Tabs de Estado + Buscador/Filtros + Tabla */}
      <Card className="overflow-hidden">
        {/* Franja única de tabs/chips interactivos de estado + Atrasadas */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <div
              className="flex items-center gap-1.5 shrink-0"
              role="tablist"
              aria-label="Filtrar órdenes por estado"
            >
              {STATUS_TABS.map((tab) => {
                const isActive = statusFilter === tab.id
                const count = statusCount(tab.id)
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setStatusFilter(tab.id)
                      setCurrentPage(1)
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                      isActive
                        ? tab.activeClass
                        : "bg-white text-slate-600 border-slate-200/90 hover:bg-slate-100/80 hover:text-slate-900"
                    }`}
                  >
                    {!isActive && tab.dotColor && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${tab.dotColor}`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold font-mono ${
                        isActive
                          ? tab.countActiveClass
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="ml-auto pl-2 flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setOnlyOverdue((prev) => !prev)
                  setCurrentPage(1)
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  onlyOverdue
                    ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                    : overdueCount > 0
                      ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/80"
                      : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                }`}
                aria-pressed={onlyOverdue}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Atrasadas</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold font-mono ${
                    onlyOverdue
                      ? "bg-white/20 text-white"
                      : overdueCount > 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {overdueCount}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Buscador + Filtros avanzados colapsables integrados en la cabecera de la tabla */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 bg-white">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Buscar por cliente, DNI, equipo o N° de orden (ej. OT-10452)..."
                className="pl-10 pr-9 py-2"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("")
                    setCurrentPage(1)
                  }}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                  onClick={resetAllFilters}
                  className="py-2 px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                  Limpiar
                </Button>
              )}
            </div>
          </div>

          {/* Panel colapsable de filtros avanzados en grilla limpia */}
          {filtersOpen && (
            <div className="mt-3.5 pt-3.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 animate-fadeIn">
              <div className="min-w-0">
                <Label htmlFor="sat-tech">Técnico asignado</Label>
                <Select
                  id="sat-tech"
                  value={technicianFilter}
                  onChange={(e) => {
                    setTechnicianFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todos">Todos</option>
                  {technicianOptions.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="sat-branch">Sucursal</Label>
                <Select
                  id="sat-branch"
                  value={branchFilter}
                  onChange={(e) => {
                    setBranchFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todas">Todas</option>
                  <option value="Yofre Norte">Yofre Norte</option>
                  <option value="Alta Córdoba">Alta Córdoba</option>
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="sat-type">Tipo de equipo</Label>
                <Select
                  id="sat-type"
                  value={deviceTypeFilter}
                  onChange={(e) => {
                    setDeviceTypeFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todos">Todos</option>
                  <option value="Smartphone">Smartphone</option>
                  <option value="Tablet">Tablet</option>
                  <option value="Notebook">Notebook</option>
                </Select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="sat-brand">Marca</Label>
                <Select
                  id="sat-brand"
                  value={brandFilter}
                  onChange={(e) => {
                    setBrandFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todas">Todas</option>
                  {brandOptions.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="min-w-0 lg:col-span-2">
                <Label htmlFor="sat-from">Ingreso desde</Label>
                <Input
                  id="sat-from"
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

              <div className="min-w-0 lg:col-span-2">
                <Label htmlFor="sat-to">Ingreso hasta</Label>
                <Input
                  id="sat-to"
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
            </div>
          )}
        </div>

        {/* Tabla de Órdenes Limpia y Despejada */}
        <TableScrollContainer>
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/90">
              <tr>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Orden
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Cliente
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Equipo y Falla
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Sucursal / Técnico
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-5 py-3.5 text-right text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {paginatedOrders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="block text-sm font-extrabold text-primary">
                      OT-{order.id}
                    </span>
                    <span className="block text-2xs text-slate-400 mt-0.5">
                      {order.date}
                    </span>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="block text-sm font-bold text-slate-900">
                      {order.client}
                    </span>
                    <span className="block text-xs text-slate-400 font-mono mt-0.5">
                      DNI {order.dni}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span className="block text-sm font-bold text-slate-900">
                      {order.device}
                    </span>
                    <span className="block text-xs text-slate-500 max-w-xs truncate mt-0.5">
                      {order.issue}
                    </span>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className="block text-xs font-semibold text-slate-700 mb-1">
                      {order.branch}
                    </span>
                    <select
                      aria-label={`Asignar técnico a OT-${order.id}`}
                      value={order.technician}
                      onChange={(e) =>
                        handleQuickTechnicianChange(order.id, e.target.value)
                      }
                      className="min-w-[155px] w-full text-2xs font-medium bg-slate-50 border border-slate-200 rounded-lg pl-2.5 pr-7 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                    >
                      <option value="Sin asignar">Sin asignar</option>
                      {TECHNICIANS_BY_BRANCH[order.branch].map((tech) => (
                        <option key={tech} value={tech}>
                          {tech}
                        </option>
                      ))}
                      {order.technician !== "Sin asignar" &&
                        !TECHNICIANS_BY_BRANCH[order.branch].includes(
                          order.technician,
                        ) && (
                          <option value={order.technician}>
                            {order.technician}
                          </option>
                        )}
                    </select>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <select
                      aria-label={`Cambiar estado de OT-${order.id}`}
                      value={order.status}
                      onChange={(e) =>
                        handleQuickStatusChange(order, e.target.value)
                      }
                      className={`text-xs font-bold border rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer transition-colors ${getStatusSelectStyle(order.status)}`}
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option
                          key={st}
                          value={st}
                          className="bg-white text-slate-800"
                        >
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {order.status === "Listo para Entrega" && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setDeliveringOrder(order)}
                          className="px-2.5 py-1.5 text-xs font-bold"
                          title="Entregar y cobrar orden en Caja"
                        >
                          <CreditCard className="w-3.5 h-3.5 mr-1" />
                          Entregar
                        </Button>
                      )}
                      <Link to={`/servicio-tecnico/${order.id}`}>
                        <Button
                          variant="outline"
                          className="px-3 py-1.5 text-xs font-semibold text-primary border-primary/25 hover:bg-blue-50"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1.5" />
                          Ver Orden
                        </Button>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    No se encontraron órdenes de trabajo para los filtros
                    seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableScrollContainer>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredOrders.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="órdenes"
        />
      </Card>

      {/* Modal de Consulta de Garantía por IMEI */}
      {warrantyModalOpen && (
        <Modal
          title="Consultar Garantía por IMEI"
          onClose={() => setWarrantyModalOpen(false)}
        >
          <WarrantyLookup embedded autoFocus />
        </Modal>
      )}

      {/* Modal de Entrega y Cobro conectado automáticamente a Caja */}
      <DeliverOrderModal
        order={deliveringOrder}
        onClose={() => setDeliveringOrder(null)}
        onConfirm={handleConfirmDelivery}
      />
    </div>
  )
}
