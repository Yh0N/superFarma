import { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, Cell,
} from 'recharts'
import { getStatus } from '../utils/status'
import { fmtPrice } from '../utils/format'
import { invimaLabel } from '../utils/constants'
import './Pages.css'

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'#FFFDF8', border:'1.5px solid #DCD2BC', borderRadius:10, padding:'8px 12px', fontSize:12, boxShadow:'0 4px 16px rgba(0,0,0,.1)' }}>
      <p style={{ fontWeight:700, marginBottom:4, color:'#151515', maxWidth:160, wordBreak:'break-word' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill, fontWeight:600 }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  )
}

export default function Reabastecimiento({ products }) {
  const criticos = useMemo(() =>
    products
      .filter(p => getStatus(p) === 'out' || getStatus(p) === 'low')
      .sort((a, b) => a.stock - b.stock),
    [products]
  )

  const agotados = criticos.filter(p => p.stock === 0)
  const bajos    = criticos.filter(p => p.stock >  0)

  // Gráfica horizontal: stock actual vs mínimo (top 12 más críticos)
  const chartData = useMemo(() =>
    criticos.slice(0, 12).map(p => ({
      name:    p.nombre.length > 20 ? p.nombre.slice(0, 19) + '…' : p.nombre,
      Actual:  p.stock,
      Mínimo:  p.stockMin,
      agotado: p.stock === 0,
    })),
    [criticos]
  )

  const imprimir     = () => window.print()
  const exportarExcel = () => {
    if (typeof XLSX === 'undefined') return alert('XLSX no disponible')
    const rows = criticos.map(p => ({
      Producto:    p.nombre,
      Codigo:      p.codigo || '',
      Invima:      p.invimaEstado || 'Vigente',
      Laboratorio: p.laboratorio || '',
      Proveedor:   p.proveedorNombre || '',
      StockActual: p.stock,
      StockMinimo: p.stockMin,
      'A Pedir':   Math.max(0, (p.stockMin * 3) - p.stock),
      Unidad:      p.unidad || '',
      PrecioUnit:  p.precio,
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    ws['!cols'] = [30,14,10,18,20,12,12,10,10,12].map(w => ({ wch: w }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Reabastecimiento')
    XLSX.writeFile(wb, `SuperFarma_Pedido_${new Date().toISOString().slice(0,10)}.xlsx`)
  }

  if (criticos.length === 0) {
    return (
      <div className="page-section page-reabastecimiento">
        <div className="page-section-header">
          <h2 className="page-section-title">Lista de reabastecimiento</h2>
        </div>
        <div className="page-empty" style={{ background:'#EAF6E4', border:'2px dashed #BFE3B4', borderRadius:16 }}>
          <span className="material-symbols-outlined" style={{ fontSize:48, color:'#22c55e' }}>inventory</span>
          <p style={{ color:'#166534', fontWeight:700 }}>¡Inventario en buen estado!</p>
          <p style={{ color:'#15803d', fontSize:13 }}>No hay productos agotados ni con stock bajo.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-section page-reabastecimiento">
      <div className="page-section-header">
        <div>
          <h2 className="page-section-title">Lista de reabastecimiento</h2>
          <span className="page-section-sub">{criticos.length} producto{criticos.length !== 1 ? 's' : ''} requieren pedido</span>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-success" onClick={exportarExcel}>
            <span className="material-symbols-outlined">download</span>
            Exportar pedido
          </button>
          <button className="btn btn-light" onClick={imprimir}>
            <span className="material-symbols-outlined">print</span>
            Imprimir
          </button>
        </div>
      </div>

      {/* Resumen */}
      <div className="reab-resumen">
        <div className="reab-stat reab-stat-danger">
          <span className="reab-stat-num">{agotados.length}</span>
          <span className="reab-stat-label">Agotados</span>
        </div>
        <div className="reab-stat reab-stat-warning">
          <span className="reab-stat-num">{bajos.length}</span>
          <span className="reab-stat-label">Stock bajo</span>
        </div>
      </div>

      {/* Gráfica: Stock actual vs mínimo requerido */}
      <div className="dash-chart-card" style={{ marginBottom: 20 }}>
        <h3 className="dash-chart-title">
          <span className="material-symbols-outlined">compare_arrows</span>
          Stock actual vs mínimo requerido{criticos.length > 12 ? ' (top 12 más críticos)' : ''}
        </h3>
        <ResponsiveContainer width="100%" height={Math.max(200, chartData.length * 36)}>
          <BarChart data={chartData} layout="vertical" margin={{ top:4, right:16, left:4, bottom:4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EFE8D8" horizontal={false} />
            <XAxis type="number" tick={{ fontSize:10, fill:'#8C8474' }} allowDecimals={false} />
            <YAxis type="category" dataKey="name" tick={{ fontSize:11, fill:'#2B2B2A' }} width={140} />
            <Tooltip content={<Tip />} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
            <Bar dataKey="Mínimo" fill="#DCD2BC" radius={[0,4,4,0]} barSize={10} />
            <Bar dataKey="Actual" radius={[0,4,4,0]} barSize={10}>
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.agotado ? '#f43f5e' : '#f59e0b'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div style={{ display:'flex', gap:16, fontSize:11, color:'#6E6759', justifyContent:'center', marginTop:8 }}>
          <span style={{ display:'flex', alignItems:'center', gap:4 }}>
            <span style={{ width:10, height:10, borderRadius:2, background:'#f43f5e', display:'inline-block' }}/>Agotado
          </span>
          <span style={{ display:'flex', alignItems:'center', gap:4 }}>
            <span style={{ width:10, height:10, borderRadius:2, background:'#f59e0b', display:'inline-block' }}/>Stock bajo
          </span>
          <span style={{ display:'flex', alignItems:'center', gap:4 }}>
            <span style={{ width:10, height:10, borderRadius:2, background:'#DCD2BC', display:'inline-block' }}/>Mínimo requerido
          </span>
        </div>
      </div>

      {/* Agotados */}
      {agotados.length > 0 && (
        <>
          <div className="reab-section-label reab-danger">
            <span className="material-symbols-outlined">remove_shopping_cart</span>
            AGOTADOS — Pedido urgente
          </div>
          <ProductTable products={agotados} urgente />
        </>
      )}

      {/* Bajos */}
      {bajos.length > 0 && (
        <>
          <div className="reab-section-label reab-warning">
            <span className="material-symbols-outlined">warning</span>
            STOCK BAJO — Reponer pronto
          </div>
          <ProductTable products={bajos} />
        </>
      )}
    </div>
  )
}

function ProductTable({ products, urgente }) {
  return (
    <div className="table-wrapper" style={{ marginBottom:20 }}>
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Invima</th>
            <th>Proveedor</th>
            <th style={{ textAlign:'right' }}>Stock actual</th>
            <th style={{ textAlign:'right' }}>Stock mínimo</th>
            <th style={{ textAlign:'right' }}>Sugerido a pedir</th>
            <th style={{ textAlign:'right' }}>Precio unit.</th>
          </tr>
        </thead>
        <tbody>
          {products.map(p => {
            const sugerido = Math.max(0, (p.stockMin * 3) - p.stock)
            return (
              <tr key={p.id}>
                <td>
                  <strong style={{ color: urgente ? '#dc2626' : '#151515' }}>{p.nombre}</strong>
                  {p.codigo && <small style={{ display:'block', color:'#8C8474', fontSize:11 }}>{p.codigo}</small>}
                </td>
                <td>
                  <span className={`invima-badge invima-${p.invimaEstado || 'vigente'}`}>
                    <span className="invima-dot" />
                    {invimaLabel(p.invimaEstado)}
                  </span>
                </td>
                <td style={{ color:'#6E6759' }}>{p.proveedorNombre || <span style={{ color:'#CFC7B5' }}>—</span>}</td>
                <td style={{ textAlign:'right' }}>
                  <strong style={{ color: p.stock === 0 ? '#dc2626' : '#d97706' }}>{p.stock}</strong>
                  <small style={{ color:'#8C8474' }}> {p.unidad || ''}</small>
                </td>
                <td style={{ textAlign:'right', color:'#6E6759' }}>{p.stockMin}</td>
                <td style={{ textAlign:'right' }}>
                  <strong style={{ color:'#00A79C' }}>{sugerido}</strong>
                </td>
                <td style={{ textAlign:'right', color:'#6E6759' }}>{fmtPrice(p.precio)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
