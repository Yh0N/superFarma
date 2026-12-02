import { useState } from 'react'
import { api } from '../../api/client'
import { fmtDate } from '../../utils/format'
import { seccionLabel } from '../../utils/muebles'
import { invimaLabel } from '../../utils/constants'

export function ExportButtons({ products }) {
  const [loading, setLoading] = useState(false)

  const baseRows = () =>
    products.map((p) => ({
      Codigo:              p.codigo || '',
      Nombre:              p.nombre,
      Invima:              invimaLabel(p.invimaEstado),
      RegistroInvima:      p.registroInvima || '',
      RegistroSanitario:   p.registroSanitario || '',
      Lote:                p.lote || '',
      Presentacion:        p.presentacion || '',
      Concentracion:       p.concentracion || '',
      FechaIngreso:        fmtDate(p.fechaIngreso),
      NumeroFactura:       p.numeroFactura || '',
      Laboratorio:         p.laboratorio || '',
      Stock:               p.stock,
      StockMin:            p.stockMin,
      PrecioVenta:         p.precio,
      PrecioCosto:         p.precioCosto || 0,
      Vencimiento:         fmtDate(p.vencimiento),
      Unidad:              p.unidad || '',
      Proveedor:           p.proveedorNombre || '',
      Mueble:              p.muebleNombre || '',
      TipoMueble:          p.muebleTipo   || '',
      Seccion:             p.seccion       ? seccionLabel(p.muebleTipo, p.muebleSecciones, p.seccion) : '',
      UbicacionNotas:      p.ubicacion    || '',
      Lotes:               p.lotesCount || 0,
    }))

  const fetchAllLotes = async () => {
    const withLotes = products.filter((p) => p.lotesCount > 0)
    const rows = []
    for (const p of withLotes) {
      const lotes = await api.getLotes(p.id)
      for (const l of lotes) {
        rows.push({
          'Codigo Producto':   p.codigo || '',
          'Nombre Producto':   p.nombre,
          Invima:              invimaLabel(p.invimaEstado),
          'Registro Invima':   p.registroInvima || '',
          'Registro Sanitario': p.registroSanitario || '',
          Lote:                l.lote || p.lote || '',
          Presentacion:        p.presentacion || '',
          Concentracion:       p.concentracion || '',
          Laboratorio:         p.laboratorio || '',
          'Cantidad Lote':     l.cantidad,
          Vencimiento:         fmtDate(l.vencimiento),
          Notas:               l.notas || '',
        })
      }
    }
    return rows
  }

  const exportExcel = async () => {
    if (typeof XLSX === 'undefined') return alert('XLSX no disponible')
    setLoading(true)
    try {
      const wb = XLSX.utils.book_new()

      // Hoja 1 — Inventario general
      const ws1 = XLSX.utils.json_to_sheet(baseRows())
      styleSheet(ws1, [14, 30, 10, 16, 16, 10, 14, 12, 12, 14, 18, 8, 8, 12, 12, 14, 10, 20, 20, 10, 8, 20, 6])
      XLSX.utils.book_append_sheet(wb, ws1, 'Inventario')

      // Hoja 2 — Lotes (solo si hay alguno)
      const loteRows = await fetchAllLotes()
      if (loteRows.length > 0) {
        const ws2 = XLSX.utils.json_to_sheet(loteRows)
        styleSheet(ws2, [16, 30, 10, 16, 16, 10, 14, 14, 18, 14, 14, 22])
        XLSX.utils.book_append_sheet(wb, ws2, 'Lotes')
      }

      XLSX.writeFile(wb, `SuperFarma_${today()}.xlsx`)
    } finally {
      setLoading(false)
    }
  }

  const exportCSV = async () => {
    if (typeof XLSX === 'undefined') return alert('XLSX no disponible')
    setLoading(true)
    try {
      const allRows = [...baseRows()]
      const loteRows = await fetchAllLotes()

      // CSV productos
      const ws1 = XLSX.utils.json_to_sheet(allRows)
      const csv1 = XLSX.utils.sheet_to_csv(ws1)
      download(csv1, `SuperFarma_Inventario_${today()}.csv`, 'text/csv')

      // CSV lotes (si hay)
      if (loteRows.length > 0) {
        const ws2 = XLSX.utils.json_to_sheet(loteRows)
        const csv2 = XLSX.utils.sheet_to_csv(ws2)
        download(csv2, `SuperFarma_Lotes_${today()}.csv`, 'text/csv')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dropdown">
      <button className="btn btn-success" disabled={loading}>
        <span className="material-symbols-outlined" style={{ fontSize: 17 }}>download</span>
        {loading ? 'Exportando...' : 'Exportar ▾'}
      </button>
      <div className="dropdown-menu">
        <button onClick={exportExcel} disabled={loading}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>table_chart</span>
          Excel — Inventario + Lotes
        </button>
        <button onClick={exportCSV} disabled={loading}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>description</span>
          CSV (dos archivos)
        </button>
        <hr />
        <button onClick={() => window.print()}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>print</span>
          Imprimir
        </button>
      </div>
    </div>
  )
}

/* ── helpers ── */
function today() { return new Date().toISOString().slice(0, 10) }

function download(content, filename, mime) {
  const a = document.createElement('a')
  a.href = `data:${mime};charset=utf-8,` + encodeURIComponent(content)
  a.download = filename
  a.click()
}

function styleSheet(ws, colWidths) {
  ws['!cols'] = colWidths.map((w) => ({ wch: w }))
}
