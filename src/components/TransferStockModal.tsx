import React, { useEffect, useState } from "react"
import { ArrowRight, AlertCircle, ArrowLeftRight } from "lucide-react"
import Modal from "./Modal"
import { Button, Input, Label, Select } from "./ui"
import type {
  InventoryBranch,
  InventoryItem,
} from "../data/inventoryStore"

const BRANCHES: InventoryBranch[] = ["Yofre Norte", "Alta Córdoba"]

export default function TransferStockModal({
  isOpen,
  items,
  initialProductId,
  onClose,
  onConfirm,
}: {
  isOpen: boolean
  items: InventoryItem[]
  initialProductId: string | null
  onClose: () => void
  onConfirm: (payload: {
    productId: string
    fromBranch: InventoryBranch
    toBranch: InventoryBranch
    quantity: number
    note: string
  }) => { ok: true; productName: string } | { ok: false; error: string }
}) {
  const [productId, setProductId] = useState("")
  const [fromBranch, setFromBranch] = useState<InventoryBranch>("Yofre Norte")
  const [toBranch, setToBranch] = useState<InventoryBranch>("Alta Córdoba")
  const [quantity, setQuantity] = useState("1")
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const defaultItem =
      (initialProductId && items.find((i) => i.id === initialProductId)) ||
      items.find((i) => i.stockYofre > 0 || i.stockAlta > 0) ||
      items[0]

    if (defaultItem) {
      setProductId(defaultItem.id)
      if (defaultItem.stockYofre > 0) {
        setFromBranch("Yofre Norte")
        setToBranch("Alta Córdoba")
      } else {
        setFromBranch("Alta Córdoba")
        setToBranch("Yofre Norte")
      }
    }
    setQuantity("1")
    setNote("")
    setError(null)
  }, [isOpen, initialProductId, items])

  if (!isOpen) return null

  const selectedProduct = items.find((i) => i.id === productId) ?? null
  const stockYofre = selectedProduct?.stockYofre ?? 0
  const stockAlta = selectedProduct?.stockAlta ?? 0
  const originStock = fromBranch === "Yofre Norte" ? stockYofre : stockAlta
  const destStock = toBranch === "Yofre Norte" ? stockYofre : stockAlta
  const parsedQty = Math.max(0, Math.floor(Number(quantity) || 0))

  const handleFromBranchChange = (nextFrom: InventoryBranch) => {
    setFromBranch(nextFrom)
    if (nextFrom === toBranch) {
      setToBranch(nextFrom === "Yofre Norte" ? "Alta Córdoba" : "Yofre Norte")
    }
    setError(null)
  }

  const handleToBranchChange = (nextTo: InventoryBranch) => {
    setToBranch(nextTo)
    if (nextTo === fromBranch) {
      setFromBranch(nextTo === "Yofre Norte" ? "Alta Córdoba" : "Yofre Norte")
    }
    setError(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!selectedProduct) {
      setError("Seleccioná un producto para transferir.")
      return
    }
    if (fromBranch === toBranch) {
      setError("La sucursal destino debe ser distinta a la de origen.")
      return
    }
    if (parsedQty < 1) {
      setError("Ingresá una cantidad mayor o igual a 1.")
      return
    }
    if (parsedQty > originStock) {
      setError(
        `No hay stock suficiente en ${fromBranch} (disponible: ${originStock} un.).`,
      )
      return
    }

    const result = onConfirm({
      productId: selectedProduct.id,
      fromBranch,
      toBranch,
      quantity: parsedQty,
      note,
    })

    if (!result.ok) {
      setError(result.error)
      return
    }
    onClose()
  }

  return (
    <Modal title="Transferir Stock entre Sucursales" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <Label htmlFor="transfer-product">Producto *</Label>
          <Select
            id="transfer-product"
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value)
              setError(null)
            }}
          >
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id} — {item.name} (Yofre: {item.stockYofre} · Alta Cba:{" "}
                {item.stockAlta})
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <Label htmlFor="transfer-from">Sucursal Origen *</Label>
            <Select
              id="transfer-from"
              value={fromBranch}
              onChange={(e) =>
                handleFromBranchChange(e.target.value as InventoryBranch)
              }
            >
              {BRANCHES.map((branch) => {
                const avail =
                  branch === "Yofre Norte" ? stockYofre : stockAlta
                return (
                  <option key={branch} value={branch}>
                    {branch} ({avail} un. disp.)
                  </option>
                )
              })}
            </Select>
          </div>

          <div>
            <Label htmlFor="transfer-to">Sucursal Destino *</Label>
            <Select
              id="transfer-to"
              value={toBranch}
              onChange={(e) =>
                handleToBranchChange(e.target.value as InventoryBranch)
              }
            >
              {BRANCHES.filter((b) => b !== fromBranch).map((branch) => {
                const avail =
                  branch === "Yofre Norte" ? stockYofre : stockAlta
                return (
                  <option key={branch} value={branch}>
                    {branch} (actual: {avail} un.)
                  </option>
                )
              })}
            </Select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="transfer-qty">Cantidad a transferir *</Label>
            <span className="text-[11px] font-semibold text-slate-500 mb-1.5">
              Disponible en {fromBranch}:{" "}
              <strong
                className={`font-mono ${
                  originStock === 0 ? "text-rose-600" : "text-[#00559D]"
                }`}
              >
                {originStock} un.
              </strong>
            </span>
          </div>
          <Input
            id="transfer-qty"
            type="number"
            min="1"
            max={Math.max(1, originStock)}
            required
            disabled={originStock === 0}
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value)
              setError(null)
            }}
            className="font-mono font-bold"
          />
        </div>

        {/* Vista previa limpia del resultado en ambas sucursales */}
        {selectedProduct && originStock > 0 && parsedQty >= 1 && parsedQty <= originStock && (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">{fromBranch}:</span>
              <span className="font-mono text-slate-400">{originStock}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <strong className="font-mono text-rose-600">
                {originStock - parsedQty} un.
              </strong>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-600">{toBranch}:</span>
              <span className="font-mono text-slate-400">{destStock}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <strong className="font-mono text-emerald-600">
                {destStock + parsedQty} un.
              </strong>
            </div>
          </div>
        )}

        <div>
          <Label htmlFor="transfer-note">Observación (opcional)</Label>
          <Input
            id="transfer-note"
            type="text"
            placeholder="Ej. Reposición por faltante en mostrador..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            icon={ArrowLeftRight}
            disabled={originStock === 0}
            className="w-full sm:w-auto font-bold"
          >
            Confirmar Transferencia
          </Button>
        </div>
      </form>
    </Modal>
  )
}
