import { useState, useEffect, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts'
import { api } from '../api/client'
import './Pages.css'

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'#FFFDF8', border:'1.5px solid #DCD2BC', borderRadius:10, padding:'8px 12px', fontSize:12, boxShadow:'0 4px 16px rgba(0,0,0,.1)' }}>
      {label && <p style={{ fontWeight:700, marginBottom:4, color:'#151515' }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill, fontWeight:600 }}>
          {p.name}: {p.value > 0 ? '+' : ''}{p.value}
        </p>
      ))}
    </div>
  )
}

export default function Movimientos() {
  const [movs,    setMovs]    = useState([])
  const [loading, setLoading] = useState(true)
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', tipo: '' })

  const load = async () => {
    setLoading(true)
    try {
      const params = {}
      if (filtros.desde) params.desde = filtros.desde
      if (filtros.hasta) params.hasta = filtros.hasta
      if (filtros.tipo)  params.tipo  = filtros.tipo
      const data = await api.getMovimientos(params)
      setMovs(data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const set = (k) => (e) => setFiltros(f => ({ ...f, [k]: e.target.value }))

  const resumen = movs.reduce((acc, m) => {
    if (m.cantidad > 0) acc.entradas += m.cantidad
    else acc.salidas += Math.abs(m.cantidad)
    return acc
  }, { entradas: 0, salidas: 0 })

  // Agregar movimientos por día para la gráfica
  const dailyData = useMemo(() => {
    const map = {}
    for (const m of movs) {
      const dia = typeof m.fecha === 'string' ? m.fecha.slice(0, 10) : ''
      if (!dia) continue
      if (!map[dia]) map[dia] = { dia: dia.slice(5), Entradas: 0, Salidas: 0 }
      if (m.cantidad > 0) map[dia].Entradas += m.cantidad
      else map[dia].Salidas += Math.abs(m.cantidad)
    }
    return Object.values(map).sort((a, b) => a.dia.localeCompare(b.dia))
  }, [movs])

  return (
    <div className="page-section page-movimientos">
      <div className="page-section-header">
        <div>
          <h2 className="page-section-title">Historial de movimientos</h2>
          <span className="page-section-sub">{movs.length} registros</span>
        </div>
      </div>

      {/* Filtros */}
      <div className="mov-filtros">
        <div className="form-group" style={{ flex:1, minWidth:140 }}>
          <label>Desde</label>
          <input type="date" value={filtros.desde} onChange={set('desde')} />
        </div>
        <div className="form-group" style={{ flex:1, minWidth:140 }}>
          <label>Hasta</label>
          <input type="date" value={filtros.hasta} onChange={set('hasta')} />
        </div>
        <div className="form-group" style={{ flex:1, minWidth:140 }}>
          <label>Tipo</label>
          <select value={filtros.tipo} onChange={set('tipo')}>
            <option value="">Todos</option>
            <option value="entrada">Entradas (+)</option>
            <option value="salida">Salidas (−)</option>
          </select>
        </div>
        <button className="btn btn-primary" style={{ alignSelf:'flex-end' }} onClick={load} disabled={loading}>
          <span className="material-symbols-outlined">search</span>
          Filtrar
        </button>
      </div>

      {/* Resumen */}
      <div className="mov-resumen">
        <div className="mov-stat mov-stat-entrada">
          <span className="material-symbols-outlined">trending_up</span>
          <div>
            <span className="mov-stat-num">+{resumen.entradas}</span>
            <span className="mov-stat-label">Total entradas</span>
          </div>
        </div>
        <div className="mov-stat mov-stat-salida">
          <span className="material-symbols-outlined">trending_down</span>
          <div>
            <span className="mov-stat-num">−{resumen.salidas}</span>
            <span className="mov-stat-label">Total salidas</span>
          </div>
        </div>
        <div className="mov-stat mov-stat-net">
          <span className="material-symbols-outlined">balance</span>
          <div>
            <span className="mov-stat-num" style={{ color: resumen.entradas - resumen.salidas >= 0 ? '#16a34a' : '#dc2626' }}>
              {resumen.entradas - resumen.salidas >= 0 ? '+' : ''}{resumen.entradas - resumen.salidas}
            </span>
            <span className="mov-stat-label">Balance neto</span>
          </div>
        </div>
      </div>

      {/* Gráfica de movimientos por día */}
      {!loading && dailyData.length > 1 && (
        <div className="dash-chart-card" style={{ marginBottom: 20 }}>
          <h3 className="dash-chart-title">
            <span className="material-symbols-outlined">bar_chart</span>
            Entradas y salidas por día
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={dailyData} margin={{ top:4, right:8, left:-16, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFE8D8" />
              <XAxis dataKey="dia" tick={{ fontSize:10, fill:'#8C8474' }} />
              <YAxis tick={{ fontSize:10, fill:'#8C8474' }} allowDecimals={false} />
              <Tooltip content={<Tip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
              <Bar dataKey="Entradas" fill="#22c55e" radius={[4,4,0,0]} barSize={16} />
              <Bar dataKey="Salidas"  fill="#f43f5e" radius={[4,4,0,0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {loading
        ? <div className="page-empty"><span className="material-symbols-outlined spin">progress_activity</span><p>Cargando...</p></div>
        : movs.length === 0
          ? <div className="page-empty"><span className="material-symbols-outlined" style={{ fontSize:40, color:'#4DD3C8' }}>history</span><p>No hay movimientos para este filtro.</p></div>
          : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Producto</th>
                    <th style={{ textAlign:'center' }}>Cantidad</th>
                    <th>Motivo</th>
                    <th>Usuario</th>
                  </tr>
                </thead>
                <tbody>
                  {movs.map(m => (
                    <tr key={m.id}>
                      <td style={{ color:'#6E6759', fontSize:12, whiteSpace:'nowrap' }}>{m.fecha}</td>
                      <td>
                        <strong>{m.productoNombre || '—'}</strong>
                        {m.productoCodigo && <small style={{ display:'block', color:'#8C8474', fontSize:11 }}>{m.productoCodigo}</small>}
                      </td>
                      <td style={{ textAlign:'center' }}>
                        <span className={`mov-badge ${m.cantidad > 0 ? 'mov-entrada' : 'mov-salida'}`}>
                          {m.cantidad > 0 ? '+' : ''}{m.cantidad}
                        </span>
                      </td>
                      <td style={{ color:'#6E6759', fontSize:13 }}>{m.motivo || <span style={{ color:'#CFC7B5' }}>—</span>}</td>
                      <td style={{ color:'#6E6759', fontSize:12 }}>{m.usuarioNombre || m.usuario || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      }
    </div>
  )
}
