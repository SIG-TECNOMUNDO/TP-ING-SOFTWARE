import React, { useEffect, useState } from "react"
import { CreditCard, CheckCircle2, AlertCircle } from "lucide-react"
import Modal from "./Modal"
import { Button, Input, Label, Select } from "./ui"
import type { ServiceOrderRecord } from "../data/ordersStore"

export type DeliveryPaymentMethod =
  | "Efectivo"
  | "Tarjeta"
  | "Transferencia"
  | "Mixto"

export default function DeliverOrderModal({
  order,
  onClose,
  onConfirm,
}: {
  order: ServiceOrderRecord | null
  onClose: () => void
  onConfirm: (payload: {
    orderId: string
    amount: number
    paymentMethod: DeliveryPaymentMethod
    note: string
  }) => void
}) {
  const [amount, setAmount] = useState("")
  const [paymentMethod, setPaymentMethod] =
    useState<DeliveryPaymentMethod>("Efectivo")
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!order) return
    const pending = Math.max(0, order.totalCost - order.advancePaid)
    const suggested = pending > 0 ? pending : order.totalCost
    setAmount(String(suggested))
    setPaymentMethod("Efectivo")
    setNote("")
    setError(null)
  }, [order])

  if (!order) return null

  const pendingBalance = Math.max(0, order.totalCost - order.advancePaid)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const numericAmount = Number(amount)
    if (Number.isNaN(numericAmount) || numericAmount < 0) {
      setError("Ingresá un monto válido mayor o igual a 0.")
      return
    }

    onConfirm({
      orderId: order.id,
      amount: Math.round(numericAmount),
      paymentMethod,
      note: note.trim(),
    })
    onClose()
  }

  return (
    <Modal title={`Entregar y Cobrar — OT-${order.id}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900">
              {order.client} — {order.device}
            </span>
            <span className="text-2xs font-semibold text-slate-500">
              {order.branch}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Presupuesto total:{" "}
            <strong className="font-mono text-slate-800">
              $ {order.totalCost.toLocaleString("es-AR")}
            </strong>{" "}
            · Seña:{" "}
            <strong className="font-mono text-emerald-700">
              $ {order.advancePaid.toLocaleString("es-AR")}
            </strong>{" "}
            · Saldo sugerido:{" "}
            <strong className="font-mono text-[#00559D]">
              $ {pendingBalance.toLocaleString("es-AR")}
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <Label htmlFor="deliver-amount">Monto final a cobrar ($) *</Label>
            <Input
              id="deliver-amount"
              type="number"
              min="0"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="font-mono font-extrabold text-base"
            />
          </div>

          <div>
            <Label htmlFor="deliver-method">Medio de pago *</Label>
            <Select
              id="deliver-method"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as DeliveryPaymentMethod)
              }
            >
              <option value="Efectivo">Efectivo</option>
              <option value="Tarjeta">Tarjeta</option>
              <option value="Transferencia">Transferencia</option>
              <option value="Mixto">Mixto</option>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="deliver-note">Nota opcional</Label>
          <Input
            id="deliver-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej. Retira titular, garantía entregada..."
          />
        </div>

        <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200/70 flex items-start gap-2.5 text-xs text-slate-700">
          <CheckCircle2 className="w-4 h-4 text-[#00559D] shrink-0 mt-0.5" />
          <span>
            Al confirmar, la orden pasará a <strong>Entregado</strong> y se
            registrará automáticamente un ingreso en <strong>Caja</strong> bajo
            el concepto{" "}
            <span className="font-mono font-semibold">
              Servicio Técnico - OT-{order.id}
            </span>
            .
          </span>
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
            variant="secondary"
            icon={CreditCard}
            className="w-full sm:w-auto font-bold shadow-md"
          >
            Confirmar Entrega y Cobro
          </Button>
        </div>
      </form>
    </Modal>
  )
}
