import type { ServiceOrderRecord } from "../data/ordersStore"
import type { ManagedSaleRecord } from "../data/salesStore"

const COMPANY_NAME = "TecnoMundo — Ventas & Servicio Técnico"
const COMPANY_CUIT = "CUIT 30-71548921-9"
const BRANCH_ADDRESSES: Record<string, string> = {
  "Yofre Norte": "Altolaguirre 2145, B° Yofre Norte · Tel. 351-455-8899",
  "Alta Córdoba": "Mariano Fragueiro 1980, B° Alta Córdoba · Tel. 351-471-2233",
}

const escapeHtml = (value: string | number | undefined | null) =>
  String(value ?? "—")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

const moneyArs = (value: number) =>
  `$ ${Math.round(value).toLocaleString("es-AR")}`

/**
 * Imprime un documento HTML limpio usando un iframe oculto con estilos @media print dedicados
 * (no incluye sidebar ni botones del sistema y evita bloqueos de ventanas emergentes).
 */
function printHtmlDocument(title: string, bodyHtml: string) {
  const fullHtml = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 12px;
      line-height: 1.45;
    }
    .sheet {
      max-width: 760px;
      margin: 0 auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0B2B4C;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .brand-title {
      font-size: 18px;
      font-weight: 800;
      color: #0B2B4C;
      margin: 0;
    }
    .brand-sub {
      font-size: 11px;
      color: #475569;
      margin: 2px 0 0;
    }
    .doc-box {
      text-align: right;
    }
    .doc-tag {
      display: inline-block;
      background: #0B2B4C;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .doc-number {
      font-size: 16px;
      font-weight: 800;
      color: #00559D;
      margin: 5px 0 2px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .doc-date {
      font-size: 11px;
      color: #64748b;
      margin: 0;
    }
    .section {
      margin-bottom: 14px;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
    }
    .section-title {
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      padding: 7px 12px;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #334155;
    }
    .section-body {
      padding: 10px 12px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px 16px;
    }
    .field-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: #64748b;
      display: block;
    }
    .field-val {
      font-size: 12px;
      font-weight: 600;
      color: #0f172a;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      padding: 8px 10px;
      border-bottom: 1px solid #e2e8f0;
      text-align: left;
      font-size: 11.5px;
    }
    th {
      background: #f8fafc;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: #475569;
    }
    td.num, th.num { text-align: right; }
    .totals {
      margin-top: 8px;
      margin-left: auto;
      width: 280px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 12px;
    }
    .totals-row.grand {
      border-top: 2px solid #0B2B4C;
      margin-top: 6px;
      padding-top: 7px;
      font-size: 14px;
      font-weight: 800;
      color: #0B2B4C;
    }
    .warranty-box {
      background: #f8fafc;
      border: 1px dashed #94a3b8;
      border-radius: 8px;
      padding: 9px 12px;
      font-size: 11px;
      color: #334155;
      margin-bottom: 18px;
    }
    .void-banner {
      border: 2px solid #dc2626;
      color: #b91c1c;
      background: #fef2f2;
      border-radius: 8px;
      padding: 8px 12px;
      font-weight: 700;
      margin-bottom: 14px;
    }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 36px;
      margin-top: 34px;
    }
    .sig-line {
      border-top: 1px solid #334155;
      padding-top: 6px;
      text-align: center;
      font-size: 11px;
      color: #475569;
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    ${bodyHtml}
  </div>
</body>
</html>`

  const iframe = document.createElement("iframe")
  iframe.style.position = "fixed"
  iframe.style.right = "0"
  iframe.style.bottom = "0"
  iframe.style.width = "0"
  iframe.style.height = "0"
  iframe.style.border = "0"
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe)
    window.print()
    return
  }

  doc.open()
  doc.write(fullHtml)
  doc.close()

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 400)
  }

  iframe.contentWindow.onafterprint = cleanup
  window.setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    window.setTimeout(cleanup, 2500)
  }, 150)
}

/** 1. Comprobante / Orden de Ingreso SAT */
export function printOrderIntakeReceipt(order: ServiceOrderRecord) {
  const branchAddress =
    BRANCH_ADDRESSES[order.branch] ?? `Sucursal ${order.branch}`
  const totalEstimated = order.partsCost + order.laborCost
  const pendingBalance = Math.max(0, totalEstimated - order.advancePaid)

  const body = `
    <div class="header">
      <div>
        <h1 class="brand-title">${escapeHtml(COMPANY_NAME)}</h1>
        <p class="brand-sub">${escapeHtml(COMPANY_CUIT)} · Sucursal ${escapeHtml(order.branch)}</p>
        <p class="brand-sub">${escapeHtml(branchAddress)}</p>
      </div>
      <div class="doc-box">
        <span class="doc-tag">Orden de Ingreso</span>
        <div class="doc-number">OT-${escapeHtml(order.id)}</div>
        <p class="doc-date">Ingreso: ${escapeHtml(order.date)}</p>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Datos del Cliente</div>
      <div class="section-body grid-2">
        <div><span class="field-label">Titular</span><span class="field-val">${escapeHtml(order.client)}</span></div>
        <div><span class="field-label">DNI / CUIT</span><span class="field-val mono">${escapeHtml(order.dni)}</span></div>
        <div><span class="field-label">Teléfono / WhatsApp</span><span class="field-val">${escapeHtml(order.phone)}</span></div>
        <div><span class="field-label">Correo electrónico</span><span class="field-val">${escapeHtml(order.email)}</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Equipo Recepcionado</div>
      <div class="section-body grid-2">
        <div><span class="field-label">Equipo / Modelo</span><span class="field-val">${escapeHtml(order.device)} (${escapeHtml(order.deviceType)})</span></div>
        <div><span class="field-label">IMEI / N° de Serie</span><span class="field-val mono">${escapeHtml(order.imei)}</span></div>
        <div><span class="field-label">Accesorios entregados</span><span class="field-val">${escapeHtml(order.accessories)}</span></div>
        <div><span class="field-label">Técnico asignado / Prioridad</span><span class="field-val">${escapeHtml(order.technician)} · ${escapeHtml(order.priority)}</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Falla Declarada y Condición Física</div>
      <div class="section-body">
        <p style="margin:0 0 6px;"><span class="field-label">Falla reportada</span><span class="field-val">${escapeHtml(order.issue)}</span></p>
        <p style="margin:0;"><span class="field-label">Observaciones de ingreso</span><span class="field-val">${escapeHtml(order.observations)}</span></p>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Presupuesto Estimado y Seña</div>
      <div class="section-body">
        <div class="totals">
          <div class="totals-row"><span>Presupuesto estimado:</span><strong class="mono">${totalEstimated > 0 ? moneyArs(totalEstimated) : "A presupuestar"}</strong></div>
          <div class="totals-row"><span>Seña / Adelanto abonado:</span><strong class="mono">${moneyArs(order.advancePaid)}</strong></div>
          <div class="totals-row grand"><span>Saldo estimado:</span><span class="mono">${totalEstimated > 0 ? moneyArs(pendingBalance) : "Pendiente"}</span></div>
        </div>
      </div>
    </div>

    <div class="warranty-box">
      <strong>Condiciones de recepción:</strong> Conserve este comprobante para retirar el equipo. Los equipos sin retirar luego de 60 días corridos desde el aviso de finalización quedarán sujetos a costos de resguardo. TecnoMundo no se responsabiliza por pérdida de datos no respaldados previamente.
    </div>

    <div class="signatures">
      <div class="sig-line">Firma y Aclaración del Cliente</div>
      <div class="sig-line">Recepción TecnoMundo (${escapeHtml(order.branch)})</div>
    </div>
  `

  printHtmlDocument(`Orden de Ingreso OT-${order.id}`, body)
}

/** 2. Remito de Entrega SAT */
export function printOrderDeliveryRemito(order: ServiceOrderRecord) {
  const branchAddress =
    BRANCH_ADDRESSES[order.branch] ?? `Sucursal ${order.branch}`
  const totalEstimated = order.partsCost + order.laborCost
  const paidAmount =
    order.deliveryPayment?.amount ??
    Math.max(0, totalEstimated - order.advancePaid)
  const paymentMethod = order.deliveryPayment?.paymentMethod ?? "Efectivo"
  const deliveredAt =
    order.deliveryPayment?.deliveredAt ??
    new Intl.DateTimeFormat("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date())

  const body = `
    <div class="header">
      <div>
        <h1 class="brand-title">${escapeHtml(COMPANY_NAME)}</h1>
        <p class="brand-sub">${escapeHtml(COMPANY_CUIT)} · Sucursal ${escapeHtml(order.branch)}</p>
        <p class="brand-sub">${escapeHtml(branchAddress)}</p>
      </div>
      <div class="doc-box">
        <span class="doc-tag" style="background:#F56C00;">Remito de Entrega</span>
        <div class="doc-number">OT-${escapeHtml(order.id)}</div>
        <p class="doc-date">Entrega: ${escapeHtml(deliveredAt)}</p>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Titular y Equipo Entregado</div>
      <div class="section-body grid-2">
        <div><span class="field-label">Cliente</span><span class="field-val">${escapeHtml(order.client)} (DNI ${escapeHtml(order.dni)})</span></div>
        <div><span class="field-label">Equipo</span><span class="field-val">${escapeHtml(order.device)}</span></div>
        <div><span class="field-label">IMEI / N° de Serie</span><span class="field-val mono">${escapeHtml(order.imei)}</span></div>
        <div><span class="field-label">Técnico responsable</span><span class="field-val">${escapeHtml(order.technician)}</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Trabajo Realizado e Informe Técnico</div>
      <div class="section-body">
        <p style="margin:0 0 6px;"><span class="field-label">Falla original</span><span class="field-val">${escapeHtml(order.issue)}</span></p>
        <p style="margin:0;"><span class="field-label">Reparación realizada</span><span class="field-val">${escapeHtml(order.technicalReport)}</span></p>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Liquidación y Cobro</div>
      <div class="section-body">
        <div class="totals">
          <div class="totals-row"><span>Repuestos:</span><strong class="mono">${moneyArs(order.partsCost)}</strong></div>
          <div class="totals-row"><span>Mano de obra:</span><strong class="mono">${moneyArs(order.laborCost)}</strong></div>
          <div class="totals-row"><span>Seña previa descontada:</span><strong class="mono">- ${moneyArs(order.advancePaid)}</strong></div>
          <div class="totals-row"><span>Medio de pago:</span><strong>${escapeHtml(paymentMethod)}</strong></div>
          <div class="totals-row grand"><span>Monto abonado:</span><span class="mono">${moneyArs(paidAmount)}</span></div>
        </div>
      </div>
    </div>

    <div class="warranty-box">
      <strong>Garantía de Servicio Técnico (90 días):</strong> La reparación realizada cuenta con garantía de 90 días corridos sobre el trabajo y repuestos instalados, presentando este remito. No cubre daños físicos posteriores, humedad, golpes ni intervención de terceros. El cliente declara recibir el equipo funcionando a entera conformidad.
    </div>

    <div class="signatures">
      <div class="sig-line">Firma de Conformidad del Cliente (DNI ${escapeHtml(order.dni)})</div>
      <div class="sig-line">Entrega TecnoMundo (${escapeHtml(order.branch)})</div>
    </div>
  `

  printHtmlDocument(`Remito de Entrega OT-${order.id}`, body)
}

/** 3. Comprobante / Ticket de Venta */
export function printSaleTicket(sale: ManagedSaleRecord) {
  const branchAddress =
    BRANCH_ADDRESSES[sale.branch] ?? `Sucursal ${sale.branch}`

  const rowsHtml = sale.items
    .map(
      (item) => `
        <tr>
          <td>
            <strong>${escapeHtml(item.name)}</strong>
            ${
              item.imeis && item.imeis.length > 0
                ? `<div class="mono" style="font-size:10px;color:#475569;margin-top:2px;">IMEI: ${escapeHtml(item.imeis.join(", "))}</div>`
                : ""
            }
          </td>
          <td class="num mono">${item.quantity}</td>
          <td class="num mono">${moneyArs(item.price)}</td>
          <td class="num mono"><strong>${moneyArs(item.price * item.quantity)}</strong></td>
        </tr>
      `,
    )
    .join("")

  const voidBanner =
    sale.status === "Anulada"
      ? `<div class="void-banner">COMPROBANTE ANULADO · Motivo: ${escapeHtml(sale.voidReason || "Sin especificar")} (${escapeHtml(sale.voidedAt || "")})</div>`
      : ""

  const body = `
    <div class="header">
      <div>
        <h1 class="brand-title">${escapeHtml(COMPANY_NAME)}</h1>
        <p class="brand-sub">${escapeHtml(COMPANY_CUIT)} · Sucursal ${escapeHtml(sale.branch)}</p>
        <p class="brand-sub">${escapeHtml(branchAddress)}</p>
      </div>
      <div class="doc-box">
        <span class="doc-tag">Comprobante de Venta</span>
        <div class="doc-number">${escapeHtml(sale.id)}</div>
        <p class="doc-date">${escapeHtml(sale.date)} · ${escapeHtml(sale.time)} hs</p>
      </div>
    </div>

    ${voidBanner}

    <div class="section">
      <div class="section-title">Datos de la Operación</div>
      <div class="section-body grid-2">
        <div><span class="field-label">Cliente</span><span class="field-val">${escapeHtml(sale.client || "Consumidor Final")}</span></div>
        <div><span class="field-label">Vendedor</span><span class="field-val">${escapeHtml(sale.seller)}</span></div>
        <div><span class="field-label">Sucursal</span><span class="field-val">${escapeHtml(sale.branch)}</span></div>
        <div><span class="field-label">Medio de pago</span><span class="field-val">${escapeHtml(sale.paymentSummary)}</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Detalle de Artículos</div>
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th class="num">Cant.</th>
            <th class="num">Unitario</th>
            <th class="num">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <div class="section-body">
        <div class="totals">
          <div class="totals-row"><span>Subtotal:</span><strong class="mono">${moneyArs(sale.subtotal)}</strong></div>
          ${
            sale.discountAmount > 0
              ? `<div class="totals-row" style="color:#059669;"><span>Descuento aplicado:</span><strong class="mono">- ${moneyArs(sale.discountAmount)}</strong></div>`
              : ""
          }
          <div class="totals-row grand"><span>Total Cobrado:</span><span class="mono">${moneyArs(sale.total)}</span></div>
        </div>
      </div>
    </div>

    <div class="warranty-box">
      <strong>Garantía comercial:</strong> Los equipos celulares vendidos cuentan con 90 días de garantía por fallas de fábrica contra presentación de este comprobante e IMEI coincidente. Documento no válido como factura fiscal.
    </div>
  `

  printHtmlDocument(`Comprobante ${sale.id}`, body)
}
