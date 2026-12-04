import React, { useMemo, useState, useEffect } from "react"
import useBodyScrollLock from "../hooks/useBodyScrollLock"
import { useSearchParams } from "react-router-dom"
import {
  Card,
  Button,
  Badge,
  Input,
  Label,
  Select,
  TableScrollContainer,
  TablePagination,
} from "../components/ui"
import Modal from "../components/Modal"
import {
  WalletCards,
  ArrowDownRight,
  ArrowUpRight,
  PlusCircle,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Filter,
  Calculator,
  Printer,
  FileCheck2,
  Banknote,
  CreditCard,
  RotateCcw,
  X,
  SlidersHorizontal,
} from "lucide-react"
import { useAuth } from "../context/AuthContext"
import { useBranch } from "../context/BranchContext"
import {
  useCashFlowStore,
  type CashMovement,
  type MovementType,
} from "../data/cashFlowStore"

export type { CashMovement, MovementType }

const todayDateStr = () => {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

const formatMoney = (val: number) =>
  `$ ${Math.abs(val).toLocaleString("es-AR")}`

const formatDateTime = (dateStr: string) => {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(dateStr))
}

interface DailyClosureReport {
  id: string
  closedAt: string
  employee: string
  initialCash: number
  systemCashIncome: number
  systemCardIncome: number
  systemExpenses: number
  expectedTotal: number
  countedCash: number
  countedCards: number
  countedTotal: number
  difference: number
  notes: string
}

export default function CashFlow() {
  const { user } = useAuth()
  const { branches, branchId } = useBranch()
  const [searchParams, setSearchParams] = useSearchParams()

  const { movements, addCashMovement } = useCashFlowStore()

  // Inputs de filtro de fechas ("Desde" y "Hasta") + estado aplicado con botón "Filtrar"
  const [dateFromInput, setDateFromInput] = useState("")
  const [dateToInput, setDateToInput] = useState("")
  const [appliedDateRange, setAppliedDateRange] = useState<{
    from: string
    to: string
  }>({ from: "", to: "" })

  // Filtros compactos colapsables de Caja
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("Todos")
  const [typeFilter, setTypeFilter] = useState<"ALL" | MovementType>("ALL")
  const [conceptQuery, setConceptQuery] = useState("")
  const [minAmountFilter, setMinAmountFilter] = useState("")
  const [maxAmountFilter, setMaxAmountFilter] = useState("")
  const [branchFilter, setBranchFilter] = useState("Todas")

  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

  // Modal de Nuevo Movimiento
  const [isNewMovModalOpen, setIsNewMovModalOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    type: "EXPENSE" as MovementType,
    concept: "",
    paymentMethod: "Efectivo",
    amount: "",
    user: user?.name || "Operador de Turno",
  })

  // Modal de Cierre de Caja Diario y Reporte (Accesible a cualquier empleado)
  const [isClosureModalOpen, setIsClosureModalOpen] = useState(false)
  useBodyScrollLock(isClosureModalOpen)
  const [initialCashInput, setInitialCashInput] = useState("50000")
  const [countedCashInput, setCountedCashInput] = useState("")
  const [countedCardsInput, setCountedCardsInput] = useState("")
  const [closureNotes, setClosureNotes] = useState("")
  const [lastClosureReport, setLastClosureReport] =
    useState<DailyClosureReport | null>(null)

  useEffect(() => {
    if (searchParams.get("action") === "cierre") {
      setIsClosureModalOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  // Aplicar filtro de rango de fechas al hacer clic en "Filtrar"
  const handleApplyDateFilter = (e: React.FormEvent) => {
    e.preventDefault()
    setAppliedDateRange({
      from: dateFromInput,
      to: dateToInput,
    })
    setCurrentPage(1)
  }

  const handleResetDateFilter = () => {
    setDateFromInput("")
    setDateToInput("")
    setAppliedDateRange({ from: "", to: "" })
    setPaymentMethodFilter("Todos")
    setTypeFilter("ALL")
    setConceptQuery("")
    setMinAmountFilter("")
    setMaxAmountFilter("")
    setBranchFilter("Todas")
    setCurrentPage(1)
  }

  const activeAdvancedFiltersCount = [
    paymentMethodFilter !== "Todos",
    typeFilter !== "ALL",
    conceptQuery.trim().length > 0,
    minAmountFilter.trim().length > 0,
    maxAmountFilter.trim().length > 0,
    branchFilter !== "Todas",
  ].filter(Boolean).length

  const hasAnyFilter =
    Boolean(appliedDateRange.from) ||
    Boolean(appliedDateRange.to) ||
    activeAdvancedFiltersCount > 0

  // Movimientos filtrados según fechas, método, tipo/concepto, monto y sucursal
  const filteredMovements = useMemo(() => {
    const q = conceptQuery.trim().toLowerCase()
    const minVal =
      minAmountFilter.trim() === "" ? null : Number(minAmountFilter)
    const maxVal =
      maxAmountFilter.trim() === "" ? null : Number(maxAmountFilter)

    return movements.filter((mov) => {
      const movDay = mov.date.slice(0, 10)
      if (appliedDateRange.from && movDay < appliedDateRange.from) {
        return false
      }
      if (appliedDateRange.to && movDay > appliedDateRange.to) {
        return false
      }
      if (
        paymentMethodFilter !== "Todos" &&
        mov.paymentMethod !== paymentMethodFilter
      ) {
        return false
      }
      if (typeFilter !== "ALL" && mov.type !== typeFilter) {
        return false
      }
      if (
        q &&
        !mov.concept.toLowerCase().includes(q) &&
        !mov.user.toLowerCase().includes(q)
      ) {
        return false
      }
      if (minVal !== null && !Number.isNaN(minVal) && mov.amount < minVal) {
        return false
      }
      if (maxVal !== null && !Number.isNaN(maxVal) && mov.amount > maxVal) {
        return false
      }
      if (
        branchFilter !== "Todas" &&
        (mov.branch ?? "Yofre Norte") !== branchFilter
      ) {
        return false
      }
      return true
    })
  }, [
    movements,
    appliedDateRange,
    paymentMethodFilter,
    typeFilter,
    conceptQuery,
    minAmountFilter,
    maxAmountFilter,
    branchFilter,
  ])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMovements.length / PAGE_SIZE),
  )
  const safePage = Math.min(currentPage, totalPages)
  const paginatedMovements = filteredMovements.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  // Totales de la vista actual
  const summary = useMemo(() => {
    let totalIncome = 0
    let totalExpenses = 0
    let cashIncome = 0
    let cardAndDigitalIncome = 0
    let cashExpenses = 0

    for (const mov of filteredMovements) {
      if (mov.type === "INCOME") {
        totalIncome += mov.amount
        if (mov.paymentMethod === "Efectivo") {
          cashIncome += mov.amount
        } else {
          cardAndDigitalIncome += mov.amount
        }
      } else {
        totalExpenses += mov.amount
        if (mov.paymentMethod === "Efectivo") {
          cashExpenses += mov.amount
        }
      }
    }

    return {
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      cashIncome,
      cardAndDigitalIncome,
      cashExpenses,
    }
  }, [filteredMovements])

  // Cálculos automáticos para el Cierre de Caja del Turno
  const initialCash = Math.max(0, Number(initialCashInput) || 0)
  const expectedCashInDrawer = Math.max(
    0,
    initialCash + summary.cashIncome - summary.cashExpenses,
  )
  const expectedDigital = summary.cardAndDigitalIncome
  const expectedSystemTotal = expectedCashInDrawer + expectedDigital

  const countedCash =
    countedCashInput === ""
      ? expectedCashInDrawer
      : Math.max(0, Number(countedCashInput) || 0)
  const countedCards =
    countedCardsInput === ""
      ? expectedDigital
      : Math.max(0, Number(countedCardsInput) || 0)
  const countedTotal = countedCash + countedCards
  const difference = countedTotal - expectedSystemTotal

  const openClosureModal = () => {
    setCountedCashInput(String(expectedCashInDrawer))
    setCountedCardsInput(String(expectedDigital))
    setClosureNotes("")
    setIsClosureModalOpen(true)
  }

  const handleConfirmClosure = (e: React.FormEvent) => {
    e.preventDefault()
    const report: DailyClosureReport = {
      id: `CIE-${Math.floor(1000 + Math.random() * 9000)}`,
      closedAt: new Date().toLocaleString("es-AR", {
        dateStyle: "short",
        timeStyle: "short",
      }),
      employee: user?.name || "Operador de Turno",
      initialCash,
      systemCashIncome: summary.cashIncome,
      systemCardIncome: summary.cardAndDigitalIncome,
      systemExpenses: summary.totalExpenses,
      expectedTotal: expectedSystemTotal,
      countedCash,
      countedCards,
      countedTotal,
      difference,
      notes: closureNotes.trim() || "Sin observaciones adicionales.",
    }

    setLastClosureReport(report)
    setIsClosureModalOpen(false)
    setToastMessage(
      `Cierre de Caja ${report.id} y Reporte Diario generados con éxito por ${report.employee}.`,
    )
    window.setTimeout(() => setToastMessage(null), 5000)
  }

  const handleCreateMovement = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    const numAmount = parseFloat(formData.amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      setFormError("Por favor ingresá un monto válido mayor a 0.")
      return
    }

    if (!formData.concept.trim()) {
      setFormError("Por favor ingresá un concepto.")
      return
    }

    const activeBranchLabel =
      branches
        .find((b) => b.id === branchId)
        ?.name.replace(/^Sucursal\s+/i, "") ||
      user?.branchName?.replace(/^Sucursal\s+/i, "") ||
      "Yofre Norte"

    addCashMovement({
      concept: formData.concept.trim(),
      paymentMethod: formData.paymentMethod,
      user: formData.user.trim() || user?.name || "Operador",
      branch: activeBranchLabel,
      amount: numAmount,
      type: formData.type,
      source: "MANUAL",
    })
    setIsNewMovModalOpen(false)
    setToastMessage(
      `${formData.type === "INCOME" ? "Ingreso" : "Egreso"} de ${formatMoney(numAmount)} registrado en caja.`,
    )
    window.setTimeout(() => setToastMessage(null), 4000)
  }

  return (
    <div className="space-y-6">
      {/* Encabezado minimalista con acceso directo a Cierre de Caja para todos los empleados */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-heading tracking-tight">
            Caja y Movimientos
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Control minimalista de ingresos, egresos y arqueo de cierre de turno
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
          <Button
            variant="outline"
            icon={PlusCircle}
            onClick={() => {
              setFormData({
                type: "EXPENSE",
                concept: "",
                paymentMethod: "Efectivo",
                amount: "",
                user: user?.name || "Operador de Turno",
              })
              setFormError(null)
              setIsNewMovModalOpen(true)
            }}
            className="w-full sm:w-auto bg-white py-2.5 px-4 text-xs sm:text-sm font-semibold"
          >
            Registrar Movimiento
          </Button>

          <Button
            variant="secondary"
            icon={Calculator}
            onClick={openClosureModal}
            className="w-full sm:w-auto py-2.5 px-4 sm:px-5 text-xs sm:text-sm font-bold shadow-md hover:shadow-lg"
          >
            Cierre de Caja y Reporte Diario
          </Button>
        </div>
      </div>

      {/* Toast de Confirmación */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Tarjeta de Reporte Diario Generado (si el empleado acaba de cerrar turno) */}
      {lastClosureReport && (
        <Card className="p-5 border-2 border-emerald-200 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                    Reporte Diario de Cierre Emitido ({lastClosureReport.id})
                  </h2>
                  <Badge variant="green">Cerrado</Badge>
                </div>
                <p className="text-2xs text-slate-500">
                  Responsable: <strong>{lastClosureReport.employee}</strong> •
                  Fecha: {lastClosureReport.closedAt}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                icon={Printer}
                onClick={() => window.print()}
                className="text-xs py-1.5 px-3"
              >
                Imprimir Reporte
              </Button>
              <button
                type="button"
                onClick={() => setLastClosureReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Ocultar reporte"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="block text-3xs uppercase font-bold text-slate-400">
                Fondo Inicial
              </span>
              <span className="text-xs sm:text-sm font-bold font-mono text-slate-900">
                {formatMoney(lastClosureReport.initialCash)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="block text-3xs uppercase font-bold text-slate-400">
                Saldo Sistema Esperado
              </span>
              <span className="text-xs sm:text-sm font-bold font-mono text-slate-900">
                {formatMoney(lastClosureReport.expectedTotal)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="block text-3xs uppercase font-bold text-slate-400">
                Total Real Recontado
              </span>
              <span className="text-xs sm:text-sm font-bold font-mono text-[#00559D]">
                {formatMoney(lastClosureReport.countedTotal)}
              </span>
            </div>
            <div
              className={`p-3 rounded-xl border ${
                lastClosureReport.difference === 0
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : lastClosureReport.difference > 0
                    ? "bg-blue-50 border-blue-200 text-blue-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
              }`}
            >
              <span className="block text-3xs uppercase font-bold opacity-75">
                Diferencia de Caja
              </span>
              <span className="text-xs sm:text-sm font-extrabold font-mono">
                {lastClosureReport.difference === 0
                  ? "$ 0 (Exacto)"
                  : `${lastClosureReport.difference > 0 ? "+" : "-"}${formatMoney(lastClosureReport.difference)}`}
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* 3 Tarjetas Minimalistas de Resumen de Caja */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Ingresos
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-emerald-600 font-mono">
              + {formatMoney(summary.totalIncome)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200/50">
            <ArrowUpRight className="w-6 h-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Egresos
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-rose-600 font-mono">
              - {formatMoney(summary.totalExpenses)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/50">
            <ArrowDownRight className="w-6 h-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Balance Neto de Movimientos
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-slate-900 font-mono">
              {formatMoney(summary.netBalance)}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-blue-50 text-[#00559D] border border-blue-200/50">
            <WalletCards className="w-6 h-6" />
          </div>
        </Card>
      </div>

      {/* Card Principal: Filtro de Fechas ("Desde" y "Hasta" + Botón "Filtrar") y Tabla Minimalista */}
      <Card className="overflow-hidden">
        {/* Cabecera superior de la tabla con Filtro de Fechas y Panel Colapsable */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-white space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 font-heading">
                Movimientos de Caja
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Mostrando {filteredMovements.length} movimientos registrados
              </p>
            </div>

            <form
              onSubmit={handleApplyDateFilter}
              className="grid grid-cols-1 sm:flex sm:flex-wrap lg:flex-nowrap items-end gap-2.5 w-full lg:w-auto"
            >
              <div className="w-full sm:w-40">
                <Label
                  htmlFor="date-from"
                  className="text-2xs uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1"
                >
                  <Calendar className="w-3 h-3 text-primary" />
                  Desde
                </Label>
                <Input
                  id="date-from"
                  type="date"
                  value={dateFromInput}
                  onChange={(e) => setDateFromInput(e.target.value)}
                  className="py-2 text-xs"
                />
              </div>

              <div className="w-full sm:w-40">
                <Label
                  htmlFor="date-to"
                  className="text-2xs uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1"
                >
                  <Calendar className="w-3 h-3 text-primary" />
                  Hasta
                </Label>
                <Input
                  id="date-to"
                  type="date"
                  value={dateToInput}
                  onChange={(e) => setDateToInput(e.target.value)}
                  className="py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="submit"
                  variant="primary"
                  icon={Filter}
                  className="py-2 px-3.5 text-xs font-bold"
                >
                  Filtrar
                </Button>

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
                    onClick={handleResetDateFilter}
                    className="py-2 px-3 text-xs font-semibold text-slate-500 hover:text-slate-800 shrink-0"
                    title="Limpiar todos los filtros"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" />
                    Limpiar filtros
                  </Button>
                )}
              </div>
            </form>
          </div>

          {filtersOpen && (
            <div className="pt-3.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 animate-fadeIn">
              <div>
                <Label htmlFor="cash-method">Método de pago</Label>
                <Select
                  id="cash-method"
                  value={paymentMethodFilter}
                  onChange={(e) => {
                    setPaymentMethodFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="Todos">Todos</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="cash-type">Tipo de movimiento</Label>
                <Select
                  id="cash-type"
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value as "ALL" | MovementType)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                >
                  <option value="ALL">Todos</option>
                  <option value="INCOME">Ingresos (+)</option>
                  <option value="EXPENSE">Egresos (-)</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="cash-concept">Concepto</Label>
                <Input
                  id="cash-concept"
                  type="text"
                  placeholder="Venta, OT, cadetería..."
                  value={conceptQuery}
                  onChange={(e) => {
                    setConceptQuery(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="cash-min">Monto mínimo (&gt;=)</Label>
                <Input
                  id="cash-min"
                  type="number"
                  min="0"
                  placeholder="$ 0"
                  value={minAmountFilter}
                  onChange={(e) => {
                    setMinAmountFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs font-mono"
                />
              </div>

              <div>
                <Label htmlFor="cash-max">Monto máximo (&lt;=)</Label>
                <Input
                  id="cash-max"
                  type="number"
                  min="0"
                  placeholder="Sin límite"
                  value={maxAmountFilter}
                  onChange={(e) => {
                    setMaxAmountFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="py-2 text-xs font-mono"
                />
              </div>

              <div>
                <Label htmlFor="cash-branch">Sucursal</Label>
                <Select
                  id="cash-branch"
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
                  {branches
                    .map((b) => b.name.replace(/^Sucursal\s+/i, ""))
                    .filter(
                      (name) =>
                        name !== "Yofre Norte" && name !== "Alta Córdoba",
                    )
                    .map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                </Select>
              </div>
            </div>
          )}
        </div>

        {/* Tabla Minimalista: únicamente Fecha, Concepto, Método, Monto, Usuario */}
        <TableScrollContainer>
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/90">
              <tr>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Fecha
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Concepto
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Método
                </th>
                <th className="px-5 py-3.5 text-right text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Monto
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Usuario
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {paginatedMovements.map((mov) => {
                const isExpense = mov.type === "EXPENSE"
                return (
                  <tr
                    key={mov.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    {/* 1. Fecha */}
                    <td className="px-5 py-4 whitespace-nowrap text-xs text-slate-500 font-mono">
                      {formatDateTime(mov.date)}
                    </td>

                    {/* 2. Concepto */}
                    <td className="px-5 py-4 text-xs sm:text-sm font-semibold text-slate-900">
                      {mov.concept}
                    </td>

                    {/* 3. Método */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="px-2.5 py-1 bg-slate-100 rounded-full text-2xs font-semibold text-slate-700">
                        {mov.paymentMethod}
                      </span>
                    </td>

                    {/* 4. Monto (Verde para ingresos, Rojo/Naranja para egresos) */}
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <span
                        className={`inline-flex items-center justify-end gap-1 px-2.5 py-1 rounded-xl text-xs sm:text-sm font-extrabold font-mono ${
                          isExpense
                            ? "bg-rose-50 text-rose-600 border border-rose-200/60"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                        }`}
                      >
                        {isExpense ? (
                          <ArrowDownRight className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        {isExpense ? "-" : "+"} {formatMoney(mov.amount)}
                      </span>
                    </td>

                    {/* 5. Usuario */}
                    <td className="px-5 py-4 whitespace-nowrap text-xs font-medium text-slate-600">
                      {mov.user}
                    </td>
                  </tr>
                )
              })}

              {filteredMovements.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    No se encontraron movimientos en el rango de fechas
                    seleccionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableScrollContainer>

        <TablePagination
          currentPage={safePage}
          totalItems={filteredMovements.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="movimientos"
        />
      </Card>

      {/* Modal de Cierre de Caja Diario Simplificado (3 Bloques Directos) */}
      {isClosureModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto overscroll-contain animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cash-closure-title"
        >
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Cabecera Oscura */}
            <div className="px-6 py-4 bg-[#0B2B4C] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-[#F56C00] text-white">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="cash-closure-title"
                    className="text-base sm:text-lg font-bold font-heading"
                  >
                    Cierre de Caja Diario
                  </h2>
                  <p className="text-2xs text-blue-200/80">
                    Operador: {user?.name || "Empleado en Turno"} • Fecha:{" "}
                    {todayDateStr()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsClosureModalOpen(false)}
                className="p-2 rounded-xl text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleConfirmClosure}
              className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1"
            >
              {/* Bloque 1: Lo que dice el Sistema */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800 uppercase tracking-wider font-heading">
                    1. Lo que dice el Sistema
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span>Fondo inicial incluido: $</span>
                    <input
                      id="initial-cash"
                      type="number"
                      min="0"
                      value={initialCashInput}
                      onChange={(e) => setInitialCashInput(e.target.value)}
                      className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-mono font-bold text-slate-800 focus:border-primary focus:bg-white focus:outline-none"
                      aria-label="Fondo inicial de caja"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                  <div className="px-2 py-1">
                    <span className="block text-2xs uppercase font-bold text-slate-500">
                      Efectivo esperado en cajón
                    </span>
                    <span className="text-base sm:text-lg font-extrabold font-mono text-slate-900">
                      {formatMoney(expectedCashInDrawer)}
                    </span>
                  </div>

                  <div className="px-2 py-1 sm:border-l sm:border-slate-200/80 sm:pl-4">
                    <span className="block text-2xs uppercase font-bold text-slate-500">
                      Total Digital (Tarjetas/Transf.)
                    </span>
                    <span className="text-base sm:text-lg font-extrabold font-mono text-slate-900">
                      {formatMoney(expectedDigital)}
                    </span>
                  </div>

                  <div className="px-2 py-1 sm:border-l sm:border-slate-200/80 sm:pl-4">
                    <span className="block text-2xs uppercase font-bold text-[#00559D]">
                      Total General
                    </span>
                    <span className="text-base sm:text-lg font-extrabold font-mono text-[#00559D]">
                      {formatMoney(expectedSystemTotal)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bloque 2: ¿Cuánto hay realmente? */}
              <div className="space-y-2.5">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800 uppercase tracking-wider font-heading">
                  2. ¿Cuánto hay realmente?
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <Label
                      htmlFor="counted-cash"
                      className="flex items-center gap-1.5"
                    >
                      <Banknote className="w-4 h-4 text-emerald-600" />
                      Efectivo real contado ($)
                    </Label>
                    <Input
                      id="counted-cash"
                      type="number"
                      min="0"
                      required
                      value={countedCashInput}
                      onChange={(e) => setCountedCashInput(e.target.value)}
                      placeholder="0"
                      className="font-mono font-extrabold text-base sm:text-lg py-3"
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="counted-cards"
                      className="flex items-center gap-1.5"
                    >
                      <CreditCard className="w-4 h-4 text-primary" />
                      Total comprobantes digitales ($)
                    </Label>
                    <Input
                      id="counted-cards"
                      type="number"
                      min="0"
                      required
                      value={countedCardsInput}
                      onChange={(e) => setCountedCardsInput(e.target.value)}
                      placeholder="0"
                      className="font-mono font-extrabold text-base sm:text-lg py-3"
                    />
                  </div>
                </div>
              </div>

              {/* Bloque 3: Resultado del Arqueo */}
              <div className="space-y-3.5">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800 uppercase tracking-wider font-heading">
                  3. Resultado del Arqueo
                </h3>

                <div
                  className={`p-4 sm:p-5 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                    difference === 0
                      ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                      : difference < 0
                        ? "bg-rose-50 border-rose-300 text-rose-900"
                        : "bg-amber-50 border-amber-300 text-amber-950"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {difference === 0 ? (
                      <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle
                        className={`w-7 h-7 shrink-0 ${
                          difference < 0 ? "text-rose-600" : "text-amber-600"
                        }`}
                      />
                    )}
                    <div>
                      <p className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                        {difference === 0
                          ? "Da Exacto ($0)"
                          : difference < 0
                            ? `Falta Dinero (- ${formatMoney(difference)})`
                            : `Sobra Dinero (+ ${formatMoney(difference)})`}
                      </p>
                      <p className="text-xs opacity-80">
                        Contado real: {formatMoney(countedTotal)} • Esperado
                        sistema: {formatMoney(expectedSystemTotal)}
                      </p>
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono shrink-0">
                    {difference === 0
                      ? "$ 0"
                      : `${difference > 0 ? "+" : "-"} ${formatMoney(difference)}`}
                  </div>
                </div>

                <div>
                  <Label htmlFor="closure-notes">
                    Observaciones (Opcional)
                  </Label>
                  <Input
                    id="closure-notes"
                    type="text"
                    value={closureNotes}
                    onChange={(e) => setClosureNotes(e.target.value)}
                    placeholder="Ej. Turno cerrado sin novedades..."
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsClosureModalOpen(false)}
                  className="w-full sm:w-auto"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="secondary"
                  icon={FileCheck2}
                  className="w-full sm:w-auto px-6 py-2.5 font-bold shadow-md"
                >
                  Confirmar Cierre de Caja
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para Registrar Nuevo Movimiento (Ingreso / Egreso) */}
      {isNewMovModalOpen && (
        <Modal
          title="Registrar Movimiento de Caja"
          onClose={() => setIsNewMovModalOpen(false)}
        >
          <form onSubmit={handleCreateMovement} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <span className="text-xs text-rose-700 font-medium">
                  {formError}
                </span>
              </div>
            )}

            <div>
              <Label htmlFor="mov-type">Tipo de Movimiento</Label>
              <Select
                id="mov-type"
                value={formData.type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    type: e.target.value as MovementType,
                  })
                }
              >
                <option value="EXPENSE">Egreso / Salida (-)</option>
                <option value="INCOME">Ingreso (+)</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="mov-concept">Concepto *</Label>
              <Input
                id="mov-concept"
                type="text"
                required
                placeholder="Ej. Pago de cadetería, ingreso manual..."
                value={formData.concept}
                onChange={(e) =>
                  setFormData({ ...formData, concept: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="mov-payment">Método</Label>
                <Select
                  id="mov-payment"
                  value={formData.paymentMethod}
                  onChange={(e) =>
                    setFormData({ ...formData, paymentMethod: e.target.value })
                  }
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Tarjeta">Tarjeta</option>
                </Select>
              </div>

              <div>
                <Label htmlFor="mov-amount">Monto ($) *</Label>
                <Input
                  id="mov-amount"
                  type="number"
                  min="1"
                  required
                  placeholder="Ej. 5000"
                  value={formData.amount}
                  onChange={(e) =>
                    setFormData({ ...formData, amount: e.target.value })
                  }
                  className="font-mono"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="mov-user">Usuario</Label>
              <Input
                id="mov-user"
                type="text"
                required
                value={formData.user}
                onChange={(e) =>
                  setFormData({ ...formData, user: e.target.value })
                }
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsNewMovModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="primary">
                Guardar Movimiento
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
