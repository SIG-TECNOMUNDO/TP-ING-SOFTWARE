import React, { useState } from "react"
import {
  Card,
  Button,
  Input,
  Select,
  Badge,
  Label,
  TableScrollContainer,
  TablePagination,
} from "../components/ui"
import Modal from "../components/Modal"
import ProductHistoryDrawer from "../components/ProductHistoryDrawer"
import TransferStockModal from "../components/TransferStockModal"
import { useAuth } from "../context/AuthContext"
import {
  BRANCH_ALTA,
  BRANCH_YOFRE,
  type PhoneUnit,
  type StorageUnit,
} from "../data/phoneStock"
import {
  useInventoryStore,
  type InventoryBranch,
  type InventoryItem,
} from "../data/inventoryStore"
import { isImeiAlreadySold, isValidImei } from "../data/soldDevices"
import ImeiUnitsEditor, { type ImeiUnitDraft } from "../components/ImeiUnitsEditor"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Percent,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  CheckSquare,
  Layers,
  Sparkles,
  AlertCircle,
  SlidersHorizontal,
  RotateCcw,
  History,
  ArrowLeftRight,
} from "lucide-react"

const countAvailable = (units: PhoneUnit[], branchId: string) =>
  units.filter((u) => u.status === "AVAILABLE" && u.branchId === branchId)
    .length

const availableDrafts = (units: PhoneUnit[] | undefined): ImeiUnitDraft[] =>
  (units ?? [])
    .filter((u) => u.status === "AVAILABLE")
    .map(({ imei, branchId }) => ({ imei, branchId }))

const IMEI_BRANCHES = [
  { id: BRANCH_YOFRE, label: "Yofre" },
  { id: BRANCH_ALTA, label: "Alta Cba" },
]

type StockStatusCode = "OK" | "LOW" | "OUT"

function getScopedStockStatus(
  item: InventoryItem,
  branchFilter: "Todas" | InventoryBranch,
): { stock: number; status: StockStatusCode; label: string } {
  if (branchFilter === "Yofre Norte") {
    const stock = item.stockYofre
    if (stock === 0) return { stock, status: "OUT", label: "Agotado" }
    if (stock <= item.minStock)
      return { stock, status: "LOW", label: "Stock bajo" }
    return { stock, status: "OK", label: "En stock" }
  }
  if (branchFilter === "Alta Córdoba") {
    const stock = item.stockAlta
    if (stock === 0) return { stock, status: "OUT", label: "Agotado" }
    if (stock <= item.minStock)
      return { stock, status: "LOW", label: "Stock bajo" }
    return { stock, status: "OK", label: "En stock" }
  }
  const total = item.stockYofre + item.stockAlta
  if (total === 0) return { stock: total, status: "OUT", label: "Agotado" }
  if (item.stockYofre <= item.minStock || item.stockAlta <= item.minStock) {
    return { stock: total, status: "LOW", label: "Stock bajo" }
  }
  return { stock: total, status: "OK", label: "En stock" }
}

const CATEGORIES = [
  "Todas las categorías",
  "Equipos",
  "Repuestos",
  "Accesorios",
  "Audio",
]

const PRODUCT_CATEGORIES = ["Equipos", "Repuestos", "Accesorios", "Audio"]

interface ProductFormState {
  id: string
  name: string
  category: string
  price: string
  costPrice: string
  stockYofre: string
  stockAlta: string
  minStock: string
  tracksImei: boolean
  imeiUnits: ImeiUnitDraft[]
}

export default function Inventory() {
  const { user } = useAuth()
  const isAdmin = user?.role === "ADMIN"
  const {
    items: inventory,
    movements,
    saveProduct,
    deleteProduct,
    applyBulkPriceUpdate,
    transferStock,
  } = useInventoryStore()

  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("Todas las categorías")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [branchFilter, setBranchFilter] = useState<"Todas" | InventoryBranch>(
    "Todas",
  )
  const [stockStatusFilter, setStockStatusFilter] = useState<
    "ALL" | StockStatusCode
  >("ALL")
  const [brandFilter, setBrandFilter] = useState("Todas")
  const [modelFilter, setModelFilter] = useState("")
  const [storageAmountFilter, setStorageAmountFilter] = useState("")
  const [storageUnitFilter, setStorageUnitFilter] = useState<
    "ALL" | StorageUnit
  >("ALL")
  const [ramFilter, setRamFilter] = useState("Todas")
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

  // Drawer de Historial de Movimientos + Modal de Transferencia entre Sucursales
  const [historyProductId, setHistoryProductId] = useState<string | null>(null)
  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [transferInitialProductId, setTransferInitialProductId] = useState<
    string | null
  >(null)

  // Selección múltiple
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Modal ABM de Producto (Crear / Editar)
  const [productModalMode, setProductModalMode] = useState<
    "create" | "edit" | null
  >(null)
  const [editingOriginalId, setEditingOriginalId] = useState<string | null>(
    null,
  )
  const [productForm, setProductForm] = useState<ProductFormState>({
    id: "",
    name: "",
    category: "Repuestos",
    price: "",
    costPrice: "",
    stockYofre: "0",
    stockAlta: "0",
    minStock: "3",
    tracksImei: false,
    imeiUnits: [],
  })
  const [productFormError, setProductFormError] = useState<string | null>(null)

  // Modal de Actualización Masiva
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkCategory, setBulkCategory] = useState("Todas las categorías")
  const [adjustmentType, setAdjustmentType] = useState<"increase" | "decrease">(
    "increase",
  )
  const [percentage, setPercentage] = useState("")
  const [confirmBulkUpdate, setConfirmBulkUpdate] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const triggerToast = (msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage(null), 4000)
  }

  // Abrir Modal "+ Nuevo Producto"
  const openCreateModal = () => {
    const nextNum = inventory.length + 1
    const suggestedSku = `PRD-${String(nextNum).padStart(3, "0")}`
    setProductForm({
      id: suggestedSku,
      name: "",
      category: "Repuestos",
      price: "",
      costPrice: "",
      stockYofre: "0",
      stockAlta: "0",
      minStock: "3",
      tracksImei: false,
      imeiUnits: [],
    })
    setEditingOriginalId(null)
    setProductFormError(null)
    setProductModalMode("create")
  }

  // Abrir Modal "Editar Producto"
  const openEditModal = (item: InventoryItem) => {
    setProductForm({
      id: item.id,
      name: item.name,
      category: item.category,
      price: String(item.price),
      costPrice: item.costPrice != null ? String(item.costPrice) : "",
      stockYofre: String(item.stockYofre),
      stockAlta: String(item.stockAlta),
      minStock: String(item.minStock),
      tracksImei: Boolean(item.tracksImei),
      imeiUnits: availableDrafts(item.units),
    })
    setEditingOriginalId(item.id)
    setProductFormError(null)
    setProductModalMode("edit")
  }

  const closeProductModal = () => {
    setProductModalMode(null)
    setEditingOriginalId(null)
    setProductFormError(null)
  }

  // IMEI ya vendido o cargado en otro producto
  const imeiConflict = (imei: string) => {
    const ownSold = inventory
      .find((item) => item.id === editingOriginalId)
      ?.units?.some((u) => u.imei === imei && u.status === "SOLD")
    if (ownSold || isImeiAlreadySold(imei)) return "ya fue vendido"
    const other = inventory.find(
      (item) =>
        item.id !== editingOriginalId &&
        item.units?.some((u) => u.imei === imei),
    )
    return other ? `ya está cargado en ${other.name}` : null
  }

  // Guardar Producto (Alta o Edición completa)
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault()
    setProductFormError(null)

    const cleanId = productForm.id.trim().toUpperCase()
    const cleanName = productForm.name.trim()
    const numPrice = Number(productForm.price)
    const numYofre = Math.max(0, Math.round(Number(productForm.stockYofre) || 0))
    const numAlta = Math.max(0, Math.round(Number(productForm.stockAlta) || 0))
    const numMin = Math.max(0, Math.round(Number(productForm.minStock) || 0))

    if (!cleanId) {
      setProductFormError("El código o SKU del producto es obligatorio.")
      return
    }
    if (!cleanName) {
      setProductFormError("El nombre del producto es obligatorio.")
      return
    }
    if (isNaN(numPrice) || numPrice <= 0) {
      setProductFormError("Ingresá un precio de venta válido mayor a 0.")
      return
    }
    const numCost =
      productForm.costPrice.trim() === ""
        ? undefined
        : Number(productForm.costPrice)
    if (isAdmin && numCost !== undefined && (isNaN(numCost) || numCost < 0)) {
      setProductFormError("Ingresá un precio de costo válido.")
      return
    }
    // Solo el Administrador puede cambiar el costo; el resto conserva el actual
    const previousCost = inventory.find(
      (item) => item.id === editingOriginalId,
    )?.costPrice

    const duplicateSku = inventory.some(
      (item) =>
        item.id.toUpperCase() === cleanId &&
        item.id !== editingOriginalId,
    )
    if (duplicateSku) {
      setProductFormError(`Ya existe otro producto con el código ${cleanId}.`)
      return
    }

    // Celulares: un IMEI por unidad, sin repetidos ni ya vendidos
    let units: PhoneUnit[] | undefined
    if (productForm.tracksImei) {
      const all = productForm.imeiUnits.map((u) => u.imei)
      const invalid = all.filter((imei) => !isValidImei(imei))
      if (invalid.length === 1) {
        setProductFormError(
          `El IMEI ${invalid[0]} no es válido: debe tener 15 dígitos.`,
        )
        return
      }
      if (invalid.length > 1) {
        setProductFormError(
          `Hay ${invalid.length} IMEI no válidos (deben tener 15 dígitos): ${invalid.join(", ")}.`,
        )
        return
      }
      const repeated = [
        ...new Set(all.filter((imei, index) => all.indexOf(imei) !== index)),
      ]
      if (repeated.length === 1) {
        setProductFormError(`El IMEI ${repeated[0]} está cargado dos veces.`)
        return
      }
      if (repeated.length > 1) {
        setProductFormError(
          `Hay ${repeated.length} IMEI cargados dos veces: ${repeated.join(", ")}.`,
        )
        return
      }
      const previousUnits =
        inventory.find((item) => item.id === editingOriginalId)?.units ?? []
      const soldUnits = previousUnits.filter((u) => u.status === "SOLD")
      const usedElsewhere = all.find((imei) => imeiConflict(imei) !== null)
      if (usedElsewhere) {
        setProductFormError(
          `El IMEI ${usedElsewhere} ya está cargado en otro producto o fue vendido.`,
        )
        return
      }
      units = [
        ...soldUnits,
        ...productForm.imeiUnits.map((u) => ({
          ...u,
          status: "AVAILABLE" as const,
        })),
      ]
    }

    const previousItem = inventory.find(
      (item) => item.id === editingOriginalId,
    )

    const updatedItem: InventoryItem = {
      id: cleanId,
      name: cleanName,
      category: productForm.category,
      brand: previousItem?.brand,
      model: previousItem?.model,
      storageValue: previousItem?.storageValue,
      storageUnit: previousItem?.storageUnit,
      ramGb: previousItem?.ramGb,
      price: Math.round(numPrice),
      costPrice: isAdmin
        ? numCost !== undefined
          ? Math.round(numCost)
          : undefined
        : previousCost,
      stockYofre: units ? countAvailable(units, BRANCH_YOFRE) : numYofre,
      stockAlta: units ? countAvailable(units, BRANCH_ALTA) : numAlta,
      minStock: numMin,
      tracksImei: productForm.tracksImei,
      units,
    }

    saveProduct({
      item: updatedItem,
      mode: productModalMode === "create" ? "create" : "edit",
      editingOriginalId,
      userName: user?.name || "Administrador",
    })
    triggerToast(
      productModalMode === "create"
        ? `Producto "${updatedItem.name}" (${updatedItem.id}) agregado al inventario.`
        : `Producto "${updatedItem.name}" actualizado correctamente.`,
    )

    closeProductModal()
  }

  const brandOptions = Array.from(
    new Set(inventory.map((item) => item.brand).filter(Boolean) as string[]),
  ).sort()

  const ramOptions = Array.from(
    new Set(inventory.map((item) => item.ramGb).filter((v) => v != null) as number[]),
  ).sort((a, b) => a - b)

  const activeAdvancedFiltersCount = [
    branchFilter !== "Todas",
    stockStatusFilter !== "ALL",
    brandFilter !== "Todas",
    modelFilter.trim().length > 0,
    storageAmountFilter.trim().length > 0 || storageUnitFilter !== "ALL",
    ramFilter !== "Todas",
  ].filter(Boolean).length

  const hasAnyFilter =
    searchTerm.trim().length > 0 ||
    categoryFilter !== "Todas las categorías" ||
    activeAdvancedFiltersCount > 0

  const resetAllFilters = () => {
    setSearchTerm("")
    setCategoryFilter("Todas las categorías")
    setBranchFilter("Todas")
    setStockStatusFilter("ALL")
    setBrandFilter("Todas")
    setModelFilter("")
    setStorageAmountFilter("")
    setStorageUnitFilter("ALL")
    setRamFilter("Todas")
    setCurrentPage(1)
  }

  // Productos visibles según búsqueda, categoría, sucursal y filtros técnicos
  const visibleItems = inventory.filter((item) => {
    const q = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.brand?.toLowerCase().includes(q) ?? false) ||
      (item.model?.toLowerCase().includes(q) ?? false)

    const matchesCategory =
      categoryFilter === "Todas las categorías" ||
      item.category === categoryFilter

    const scoped = getScopedStockStatus(item, branchFilter)
    const matchesStockStatus =
      stockStatusFilter === "ALL" || scoped.status === stockStatusFilter

    const matchesBrand =
      brandFilter === "Todas" || item.brand === brandFilter

    const modelQ = modelFilter.trim().toLowerCase()
    const matchesModel =
      !modelQ ||
      (item.model?.toLowerCase().includes(modelQ) ?? false) ||
      item.name.toLowerCase().includes(modelQ)

    const parsedStorage = Number(storageAmountFilter.trim())
    const hasStorageAmount =
      storageAmountFilter.trim().length > 0 && !Number.isNaN(parsedStorage)
    const matchesStorageUnit =
      storageUnitFilter === "ALL" || item.storageUnit === storageUnitFilter
    const matchesStorageAmount =
      !hasStorageAmount || item.storageValue === parsedStorage

    const matchesRam =
      ramFilter === "Todas" || String(item.ramGb ?? "") === ramFilter

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStockStatus &&
      matchesBrand &&
      matchesModel &&
      matchesStorageUnit &&
      matchesStorageAmount &&
      matchesRam
    )
  })

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedItems = visibleItems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const allVisibleSelected =
    visibleItems.length > 0 &&
    visibleItems.every((item) => selectedIds.includes(item.id))
  const isIndeterminate =
    visibleItems.some((item) => selectedIds.includes(item.id)) &&
    !allVisibleSelected

  const handleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleIdSet = new Set(visibleItems.map((i) => i.id))
      setSelectedIds((prev) => prev.filter((id) => !visibleIdSet.has(id)))
    } else {
      const visibleIds = visibleItems.map((i) => i.id)
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])))
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const openBulkModal = () => {
    setPercentage("")
    setConfirmBulkUpdate(false)
    setShowBulkModal(true)
  }

  const closeBulkModal = () => {
    setShowBulkModal(false)
    setConfirmBulkUpdate(false)
  }

  const applyBulkUpdate = () => {
    const percentVal = parseFloat(percentage)
    if (isNaN(percentVal) || percentVal <= 0) return

    const factor =
      adjustmentType === "increase"
        ? 1 + percentVal / 100
        : Math.max(0, 1 - percentVal / 100)

    applyBulkPriceUpdate({
      selectedIds,
      bulkCategory,
      factor,
    })

    const actionText = adjustmentType === "increase" ? "aumento" : "descuento"
    const targetText =
      selectedIds.length > 0
        ? `${selectedIds.length} producto(s) seleccionado(s)`
        : bulkCategory === "Todas las categorías"
          ? "todos los productos"
          : `los productos de ${bulkCategory}`

    triggerToast(
      `¡Actualización exitosa! Se aplicó un ${actionText} del ${percentVal}% a ${targetText}.`,
    )
    setSelectedIds([])
    closeBulkModal()
  }

  const openTransferModal = (productId: string | null = null) => {
    setTransferInitialProductId(productId)
    setTransferModalOpen(true)
  }

  const handleConfirmTransfer = (payload: {
    productId: string
    fromBranch: InventoryBranch
    toBranch: InventoryBranch
    quantity: number
    note: string
  }) => {
    const result = transferStock({
      ...payload,
      userName: user?.name || "Administrador",
    })
    if (result.ok) {
      triggerToast(
        `Se transfirieron ${payload.quantity} un. de "${result.productName}" desde ${payload.fromBranch} hacia ${payload.toBranch}.`,
      )
    }
    return result
  }

  const historyProduct = historyProductId
    ? inventory.find((item) => item.id === historyProductId) ?? null
    : null

  return (
    <div className="space-y-6">
      {/* Encabezado y acciones principales */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-heading tracking-tight">
            Inventario
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Gestión centralizada de productos, precios, categorías y stock por
            sucursal
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5">
          <Button
            variant="outline"
            icon={ArrowLeftRight}
            onClick={() => openTransferModal(null)}
            className="w-full sm:w-auto bg-white"
          >
            Transferir Stock
          </Button>

          <Button
            variant="outline"
            icon={Percent}
            onClick={openBulkModal}
            className={`w-full sm:w-auto bg-white transition-all ${
              selectedIds.length > 0
                ? "border-primary text-primary bg-primary/5 hover:bg-primary/10 font-semibold"
                : ""
            }`}
          >
            Actualización Masiva
            {selectedIds.length > 0 && (
              <span className="ml-2 px-2 py-0.5 text-xs bg-primary text-white rounded-full font-bold">
                {selectedIds.length}
              </span>
            )}
          </Button>

          <Button
            icon={Plus}
            onClick={openCreateModal}
            className="w-full sm:w-auto font-bold shadow-md"
          >
            Nuevo Producto
          </Button>
        </div>
      </div>

      {/* Toast de confirmación */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2.5">
            <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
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

      {/* Barra de estado cuando hay productos seleccionados */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center space-x-2">
            <CheckSquare className="h-5 w-5 text-primary" />
            <span className="text-xs sm:text-sm text-blue-900 font-medium">
              <strong>{selectedIds.length}</strong> de {visibleItems.length}{" "}
              productos seleccionados
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            <Button
              variant="primary"
              className="py-1.5 px-3.5 text-xs"
              icon={Sparkles}
              onClick={openBulkModal}
            >
              Ajustar precios a la selección
            </Button>
            <button
              onClick={() => setSelectedIds([])}
              className="text-xs text-slate-500 hover:text-slate-800 underline px-2 py-1 cursor-pointer"
            >
              Deseleccionar todos
            </button>
          </div>
        </div>
      )}

      {/* Tarjeta compacta de Buscador, Categoría y Panel Colapsable de Filtros Técnicos */}
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <Input
              type="text"
              placeholder="Buscar por nombre, código SKU, marca o modelo..."
              className="pl-10 py-2"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setCurrentPage(1)
              }}
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <Select
              className="w-full sm:w-48 py-2 cursor-pointer"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setCurrentPage(1)
              }}
              aria-label="Filtrar por categoría"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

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
                Limpiar filtros
              </Button>
            )}
          </div>
        </div>

        {/* Panel colapsable de filtros técnicos y por sucursal (grilla limpia 3×2 en desktop) */}
        {filtersOpen && (
          <div className="mt-3.5 pt-3.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fadeIn">
            <div className="min-w-0">
              <Label htmlFor="inv-branch">Sucursal</Label>
              <Select
                id="inv-branch"
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value as "Todas" | InventoryBranch)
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
              <Label htmlFor="inv-stock-status">Estado de stock</Label>
              <Select
                id="inv-stock-status"
                value={stockStatusFilter}
                onChange={(e) => {
                  setStockStatusFilter(
                    e.target.value as "ALL" | StockStatusCode,
                  )
                  setCurrentPage(1)
                }}
                className="py-2 text-xs"
              >
                <option value="ALL">Todos los estados</option>
                <option value="OK">En stock</option>
                <option value="LOW">Stock bajo</option>
                <option value="OUT">Agotado</option>
              </Select>
            </div>

            <div className="min-w-0">
              <Label htmlFor="inv-brand">Marca</Label>
              <Select
                id="inv-brand"
                value={brandFilter}
                onChange={(e) => {
                  setBrandFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="py-2 text-xs"
              >
                <option value="Todas">Todas las marcas</option>
                {brandOptions.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </Select>
            </div>

            <div className="min-w-0">
              <Label htmlFor="inv-model">Modelo</Label>
              <Input
                id="inv-model"
                type="text"
                placeholder="Ej. S23 Ultra, G54, iPhone..."
                value={modelFilter}
                onChange={(e) => {
                  setModelFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="py-2 text-xs"
              />
            </div>

            <div className="min-w-0">
              <Label htmlFor="inv-storage-val">Capacidad / Almacenamiento</Label>
              <div className="flex gap-2">
                <div className="flex-1 min-w-0">
                  <Input
                    id="inv-storage-val"
                    type="number"
                    min="1"
                    placeholder="Ej. 128"
                    value={storageAmountFilter}
                    onChange={(e) => {
                      setStorageAmountFilter(e.target.value)
                      setCurrentPage(1)
                    }}
                    className="py-2 text-xs font-mono"
                  />
                </div>
                <div className="w-24 shrink-0">
                  <Select
                    aria-label="Unidad de almacenamiento"
                    value={storageUnitFilter}
                    onChange={(e) => {
                      setStorageUnitFilter(e.target.value as "ALL" | StorageUnit)
                      setCurrentPage(1)
                    }}
                    className="py-2 text-xs"
                  >
                    <option value="ALL">Todas</option>
                    <option value="GB">GB</option>
                    <option value="TB">TB</option>
                    <option value="MB">MB</option>
                  </Select>
                </div>
              </div>
            </div>

            <div className="min-w-0">
              <Label htmlFor="inv-ram">Memoria RAM</Label>
              <Select
                id="inv-ram"
                value={ramFilter}
                onChange={(e) => {
                  setRamFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="py-2 text-xs"
              >
                <option value="Todas">Todas</option>
                {ramOptions.map((ram) => (
                  <option key={ram} value={String(ram)}>
                    {ram} GB
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}
      </Card>

      {/* Tabla Principal de Inventario */}
      <Card className="overflow-hidden">
        <TableScrollContainer>
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/90">
              <tr>
                <th className="px-4 py-3.5 text-center w-12">
                  <input
                    type="checkbox"
                    className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer align-middle"
                    checked={allVisibleSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isIndeterminate
                    }}
                    onChange={handleSelectAll}
                    aria-label="Seleccionar o deseleccionar todos los productos visibles"
                  />
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Código / Producto
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Categoría
                </th>
                <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Precio de Venta
                </th>
                {isAdmin && (
                  <th className="px-5 py-3.5 text-left text-2xs font-bold text-slate-500 uppercase tracking-wider">
                    Costo / Margen
                  </th>
                )}
                {(branchFilter === "Todas" ||
                  branchFilter === "Yofre Norte") && (
                  <th className="px-5 py-3.5 text-center text-2xs font-bold text-slate-500 uppercase tracking-wider">
                    Stock Yofre
                  </th>
                )}
                {(branchFilter === "Todas" ||
                  branchFilter === "Alta Córdoba") && (
                  <th className="px-5 py-3.5 text-center text-2xs font-bold text-slate-500 uppercase tracking-wider">
                    Stock Alta Cba
                  </th>
                )}
                <th className="px-5 py-3.5 text-center text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-5 py-3.5 text-right text-2xs font-bold text-slate-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {paginatedItems.map((item) => {
                const isSelected = selectedIds.includes(item.id)
                const scopedStatus = getScopedStockStatus(item, branchFilter)

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isSelected
                        ? "bg-blue-50/50 hover:bg-blue-50/80"
                        : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="px-4 py-4 whitespace-nowrap text-center">
                      <input
                        type="checkbox"
                        className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer align-middle"
                        checked={isSelected}
                        onChange={() => toggleSelect(item.id)}
                        aria-label={`Seleccionar ${item.name}`}
                      />
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="text-left group cursor-pointer"
                      >
                        <span className="block text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#00559D] transition-colors">
                          {item.name}
                        </span>
                        <span className="block text-2xs text-slate-400 font-mono">
                          {item.id} • Mínimo alerta: {item.minStock} un.
                        </span>
                        {item.tracksImei && (
                          <span className="mt-1 inline-block rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-3xs font-bold text-[#00559D]">
                            Stock por IMEI
                          </span>
                        )}
                      </button>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <Badge
                        variant={
                          item.category === "Equipos"
                            ? "blue"
                            : item.category === "Repuestos"
                              ? "orange"
                              : item.category === "Audio"
                                ? "purple"
                                : "gray"
                        }
                      >
                        {item.category}
                      </Badge>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-xs sm:text-sm font-bold font-mono text-slate-900">
                      $ {item.price.toLocaleString("es-AR")}
                    </td>

                    {isAdmin && (
                      <td className="px-5 py-4 whitespace-nowrap text-xs font-mono text-slate-600">
                        {item.costPrice != null ? (
                          <>
                            <span className="block font-semibold">
                              $ {item.costPrice.toLocaleString("es-AR")}
                            </span>
                            <span className="block text-2xs text-emerald-600 font-semibold">
                              Margen{" "}
                              {item.price > 0
                                ? Math.round(
                                    ((item.price - item.costPrice) /
                                      item.price) *
                                      100,
                                  )
                                : 0}
                              %
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-400">Sin cargar</span>
                        )}
                      </td>
                    )}

                    {(branchFilter === "Todas" ||
                      branchFilter === "Yofre Norte") && (
                      <td className="px-5 py-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-8 px-2.5 py-1 rounded-full text-xs font-bold border ${
                            item.stockYofre === 0
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : item.stockYofre <= item.minStock
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {item.stockYofre} un.
                        </span>
                      </td>
                    )}

                    {(branchFilter === "Todas" ||
                      branchFilter === "Alta Córdoba") && (
                      <td className="px-5 py-4 whitespace-nowrap text-center">
                        <span
                          className={`inline-flex items-center justify-center min-w-8 px-2.5 py-1 rounded-full text-xs font-bold border ${
                            item.stockAlta === 0
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : item.stockAlta <= item.minStock
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {item.stockAlta} un.
                        </span>
                      </td>
                    )}

                    <td className="px-5 py-4 whitespace-nowrap text-center">
                      <Badge
                        variant={
                          scopedStatus.status === "OUT"
                            ? "red"
                            : scopedStatus.status === "LOW"
                              ? "yellow"
                              : "green"
                        }
                      >
                        {scopedStatus.label}
                      </Badge>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-1">
                        <button
                          type="button"
                          onClick={() => setHistoryProductId(item.id)}
                          className="text-slate-500 hover:text-[#00559D] transition-colors p-1.5 rounded-lg hover:bg-blue-50 cursor-pointer"
                          title="Historial de Movimientos"
                          aria-label={`Ver historial de ${item.name}`}
                        >
                          <History className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openTransferModal(item.id)}
                          className="text-slate-500 hover:text-[#F56C00] transition-colors p-1.5 rounded-lg hover:bg-orange-50 cursor-pointer"
                          title="Transferir Stock"
                          aria-label={`Transferir stock de ${item.name}`}
                        >
                          <ArrowLeftRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="text-slate-500 hover:text-primary transition-colors p-1.5 rounded-lg hover:bg-blue-50 cursor-pointer"
                          title="Editar Producto"
                          aria-label={`Editar ${item.name}`}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteProduct(item.id)
                            triggerToast(`Producto "${item.name}" eliminado.`)
                          }}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1.5 rounded-lg hover:bg-rose-50 cursor-pointer"
                          title="Eliminar"
                          aria-label={`Eliminar ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}

              {visibleItems.length === 0 && (
                <tr>
                  <td
                    colSpan={
                      (isAdmin ? 6 : 5) + (branchFilter === "Todas" ? 3 : 2)
                    }
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    No se encontraron productos que coincidan con los filtros
                    seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableScrollContainer>

        {/* Pie de tabla / Paginación uniforme (máximo 10 filas) */}
        <TablePagination
          currentPage={safePage}
          totalItems={visibleItems.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="productos"
        />
      </Card>

      {/* Modal de Alta / Edición Completa de Producto */}
      {productModalMode && (
        <Modal
          title={
            productModalMode === "create"
              ? "Nuevo Producto"
              : "Editar Producto"
          }
          onClose={closeProductModal}
        >
          <form onSubmit={handleSaveProduct} className="space-y-4">
            {productFormError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                <span className="text-xs text-rose-700 font-medium">
                  {productFormError}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <Label htmlFor="prod-sku">Código / SKU *</Label>
                <Input
                  id="prod-sku"
                  type="text"
                  required
                  value={productForm.id}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, id: e.target.value }))
                  }
                  placeholder="Ej. PRD-007"
                  className="font-mono uppercase"
                />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="prod-category">Categoría *</Label>
                <Select
                  id="prod-category"
                  value={productForm.category}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="prod-name">Nombre del Producto *</Label>
              <Input
                id="prod-name"
                type="text"
                required
                autoFocus
                value={productForm.name}
                onChange={(e) =>
                  setProductForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ej. Módulo Display Samsung S23 Original"
              />
            </div>

            {isAdmin && (
              <div>
                <Label htmlFor="prod-cost" className="whitespace-nowrap">
                  Precio de Costo ($) · solo visible para Administración
                </Label>
                <Input
                  id="prod-cost"
                  type="number"
                  min="0"
                  value={productForm.costPrice}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      costPrice: e.target.value,
                    }))
                  }
                  placeholder="Ej. 50000"
                  className="font-mono"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
              <div>
                <Label htmlFor="prod-price" className="whitespace-nowrap">
                  Precio de Venta ($) *
                </Label>
                <Input
                  id="prod-price"
                  type="number"
                  min="1"
                  required
                  value={productForm.price}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      price: e.target.value,
                    }))
                  }
                  placeholder="Ej. 85000"
                  className="font-mono font-bold"
                />
              </div>

              <div>
                <Label htmlFor="prod-min-stock" className="whitespace-nowrap">
                  Stock Mínimo para Alertas
                </Label>
                <Input
                  id="prod-min-stock"
                  type="number"
                  min="0"
                  required
                  value={productForm.minStock}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      minStock: e.target.value,
                    }))
                  }
                  className="font-mono"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <span className="block text-2xs uppercase tracking-wider font-bold text-slate-500">
                Disponibilidad por Sucursal
              </span>
              <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary"
                  checked={productForm.tracksImei}
                  onChange={(e) =>
                    setProductForm((prev) => ({
                      ...prev,
                      tracksImei: e.target.checked,
                    }))
                  }
                />
                <span className="text-xs text-slate-700">
                  <strong>Es celular (controla IMEI)</strong>
                  <span className="block text-2xs text-slate-500">
                    Se carga un IMEI por unidad y el stock se calcula solo.
                    Al vender se elige el IMEI exacto.
                  </span>
                </span>
              </label>
              {productForm.tracksImei ? (
                <ImeiUnitsEditor
                  units={productForm.imeiUnits}
                  onChange={(imeiUnits) =>
                    setProductForm((prev) => ({ ...prev, imeiUnits }))
                  }
                  branches={IMEI_BRANCHES}
                  checkImei={imeiConflict}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
                  <div>
                    <Label
                      htmlFor="prod-stock-yofre"
                      className="whitespace-nowrap truncate"
                    >
                      Stock Yofre (un.)
                    </Label>
                    <Input
                      id="prod-stock-yofre"
                      type="number"
                      min="0"
                      required
                      value={productForm.stockYofre}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          stockYofre: e.target.value,
                        }))
                      }
                      className="font-mono bg-white"
                    />
                  </div>

                  <div>
                    <Label
                      htmlFor="prod-stock-alta"
                      className="whitespace-nowrap truncate"
                    >
                      Stock Alta Cba (un.)
                    </Label>
                    <Input
                      id="prod-stock-alta"
                      type="number"
                      min="0"
                      required
                      value={productForm.stockAlta}
                      onChange={(e) =>
                        setProductForm((prev) => ({
                          ...prev,
                          stockAlta: e.target.value,
                        }))
                      }
                      className="font-mono bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={closeProductModal}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="primary" className="font-bold">
                {productModalMode === "create"
                  ? "Guardar Producto"
                  : "Guardar Cambios"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal de Actualización Masiva de Precios */}
      {showBulkModal && (
        <Modal title="Actualización Masiva de Precios" onClose={closeBulkModal}>
          <div className="space-y-5">
            {selectedIds.length > 0 ? (
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-2 text-sm text-blue-900">
                  <CheckSquare className="h-5 w-5 text-primary shrink-0" />
                  <span>
                    Aplicar a:{" "}
                    <strong className="font-semibold text-primary">
                      {selectedIds.length} producto(s) seleccionado(s)
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs text-primary hover:underline font-semibold cursor-pointer"
                >
                  Limpiar selección
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center space-x-2 text-sm text-slate-700">
                  <Layers className="h-5 w-5 text-slate-500 shrink-0" />
                  <span>
                    Aplicar a:{" "}
                    <strong className="font-semibold">
                      Todos los productos
                    </strong>{" "}
                    (filtrable por categoría)
                  </span>
                </div>

                <div>
                  <Label htmlFor="bulk-category">Filtrar por Categoría</Label>
                  <Select
                    id="bulk-category"
                    value={bulkCategory}
                    onChange={(e) => {
                      setBulkCategory(e.target.value)
                      setConfirmBulkUpdate(false)
                    }}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            )}

            <div>
              <Label>Tipo de Ajuste</Label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustmentType("increase")
                    setConfirmBulkUpdate(false)
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                    adjustmentType === "increase"
                      ? "border-primary bg-primary/10 text-primary shadow-2xs font-semibold ring-1 ring-primary"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Incrementar precio (+)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAdjustmentType("decrease")
                    setConfirmBulkUpdate(false)
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                    adjustmentType === "decrease"
                      ? "border-secondary bg-secondary/10 text-secondary shadow-2xs font-semibold ring-1 ring-secondary"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <TrendingDown className="w-4 h-4 text-secondary" />
                  Decrementar precio (-)
                </button>
              </div>
            </div>

            <div>
              <Label htmlFor="percentage-input">
                Porcentaje de{" "}
                {adjustmentType === "increase" ? "Aumento" : "Descuento"} (%)
              </Label>
              <div className="relative mt-1">
                <Input
                  id="percentage-input"
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  placeholder="Ej. 10"
                  value={percentage}
                  onChange={(e) => {
                    setPercentage(e.target.value)
                    setConfirmBulkUpdate(false)
                  }}
                />
              </div>
            </div>

            {confirmBulkUpdate && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-amber-900">
                      Confirmar actualización
                    </p>
                    <p className="mt-1 text-xs text-amber-800 leading-relaxed">
                      Se aplicará un{" "}
                      <strong>
                        {adjustmentType === "increase"
                          ? "aumento"
                          : "descuento"}{" "}
                        del {percentage}%
                      </strong>{" "}
                      sobre{" "}
                      <strong>
                        {selectedIds.length > 0
                          ? `${selectedIds.length} producto(s) seleccionado(s)`
                          : bulkCategory === "Todas las categorías"
                            ? "todos los productos"
                            : `los productos de la categoría "${bulkCategory}"`}
                      </strong>
                      . ¿Deseas continuar?
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
              <Button variant="outline" onClick={closeBulkModal}>
                Cancelar
              </Button>

              {confirmBulkUpdate ? (
                <Button
                  onClick={applyBulkUpdate}
                  variant={
                    adjustmentType === "increase" ? "primary" : "secondary"
                  }
                >
                  Confirmar{" "}
                  {adjustmentType === "increase" ? "Aumento" : "Descuento"}
                </Button>
              ) : (
                <Button
                  onClick={() => setConfirmBulkUpdate(true)}
                  disabled={!percentage || Number(percentage) <= 0}
                  variant="primary"
                >
                  Aplicar{" "}
                  {adjustmentType === "increase" ? "Aumento" : "Descuento"}
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Drawer lateral de Historial de Movimientos por producto */}
      <ProductHistoryDrawer
        product={historyProduct}
        movements={movements}
        onClose={() => setHistoryProductId(null)}
        onTransferClick={(productId) => openTransferModal(productId)}
      />

      {/* Modal de Transferencia de Stock entre Sucursales */}
      <TransferStockModal
        isOpen={transferModalOpen}
        items={inventory}
        initialProductId={transferInitialProductId}
        onClose={() => setTransferModalOpen(false)}
        onConfirm={handleConfirmTransfer}
      />
    </div>
  )
}
