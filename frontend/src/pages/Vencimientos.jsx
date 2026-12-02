import { useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts'
import { fmtDate } from '../utils/format'
import { invimaLabel } from '../utils/constants'
import './Pages.css'

const FILTROS = [
  { key: 'vencidos', label: 'Vencidos',        dias: 0,   color: '#dc2626' },
  { key: 'd7',       label: 'Vence en 7 días',  dias: 7,   color: '#f97316' },
  { key: 'd30',      label: 'Vence en 30 días', dias: 30,  color: '#f59e0b' },
  { key: 'd60',      label: 'Vence en 60 días', dias: 60,  color: '#eab308' },
  { key: 'd90',      label: 'Vence en 90 días', dias: 90,  color: '#84cc16' },
  { key: 'todos',    label: 'Todos con fecha',  dias: null },
]

const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
const diasHasta = (fechaStr) => {
  if (!fechaStr) return null
  const d = new Date(fechaStr + 'T00:00:00')
  return Math.round((d - hoy) / 86400000)
}

const MONTH_NAMES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
const urgencyBg    = (dias) => {
  if (dias <= 0)  return '#FDECEA'
  if (dias <= 7)  return '#FDF0E2'
  if (dias <= 30) return '#FFF7E0'
  if (dias <= 60) return '#FBF5D8'
  return '#F0F7DE'
}
const urgencyColor = (dias) => {
  if (dias <= 0)  return '#dc2626'
  if (dias <= 7)  return '#f97316'
  if (dias <= 30) return '#f59e0b'
  if (dias <= 60) return '#eab308'
  return '#84cc16'
}

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'#FFFDF8', border:'1.5px solid #DCD2BC', borderRadius:10, padding:'8px 12px', fontSize:12, boxShadow:'0 4px 16px rgba(0,0,0,.1)' }}>
      <p style={{ fontWeight:700, marginBottom:4, color:'#151515' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.fill || p.color, fontWeight:600 }}>
          {p.name}: {p.value} producto{p.value !== 1 ? 's' : ''}
        </p>
      ))}
    </div>
  )
}

export default function Vencimientos({ products }) {
  const [filtro, setFiltro] = useState('d30')

  const withVenc = useMemo(() =>
    products
      .filter(p => p.vencimiento)
      .map(p => ({ ...p, diasRestantes: diasHasta(p.vencimiento) }))
      .sort((a, b) => a.diasRestantes - b.diasRestantes),
    [products]
  )

  const filtered = useMemo(() => {
    if (filtro === 'todos')    return withVenc
    if (filtro === 'vencidos') return withVenc.filter(p => p.diasRestantes <= 0)
    const dias = FILTROS.find(f => f.key === filtro)?.dias ?? 30
    return withVenc.filter(p => p.diasRestantes > 0 && p.diasRestantes <= dias)
  }, [withVenc, filtro])

  const counts = useMemo(() => ({
    vencidos: withVenc.filter(p => p.diasRestantes <= 0).length,
    d7:       withVenc.filter(p => p.diasRestantes > 0 && p.diasRestantes <= 7).length,
    d30:      withVenc.filter(p => p.diasRestantes > 0 && p.diasRestantes <= 30).length,
    d60:      withVenc.filter(p => p.diasRestantes > 0 && p.diasRestantes <= 60).length,
    d90:      withVenc.filter(p => p.diasRestantes > 0 && p.diasRestantes <= 90).length,
    todos:    withVenc.length,
  }), [withVenc])

  // Gráfica: productos que vencen por mes (próximos 12 meses + vencidos)
  const mensualData = useMemo(() => {
    const now = new Date()
    const slots = []

    // Slot "Vencidos"
    const vencidos = withVenc.filter(p => p.diasRestantes < 0).length
    if (vencidos > 0) slots.push({ mes: 'Vencidos', count: vencidos, color: '#dc2626' })

    // Próximos 12 meses
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
      const fin = new Date(d.getFullYear(), d.getMonth() + 1, 1)
      const count = withVenc.filter(p => {
        const fd = new Date(p.vencimiento + 'T00:00:00')
        return fd >= d && fd < fin
      }).length
      const label = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear().toString().slice(2)}`
      const col = i === 0 ? '#f97316' : i <= 1 ? '#f59e0b' : i <= 3 ? '#eab308' : '#00A79C'
      slots.push({ mes: label, count, color: col })
    }
    return slots.filter(s => s.count > 0)
  }, [withVenc])

  return (
    <div className="page-section page-vencimientos">
      <div className="page-section-header">
        <h2 className="page-section-title">Control de vencimientos</h2>
        <span className="page-section-sub">{withVenc.length} productos con fecha de vencimiento registrada</span>
      </div>

      {/* Gráfica de vencimientos por mes */}
      {mensualData.length > 0 && (
        <div className="dash-chart-card" style={{ marginBottom: 20 }}>
          <h3 className="dash-chart-title">
            <span className="material-symbols-outlined">calendar_month</span>
            Vencimientos por mes — próximos 12 meses
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={mensualData} margin={{ top:4, right:8, left:-16, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFE8D8" />
              <XAxis dataKey="mes" tick={{ fontSize:11, fill:'#6E6759' }} />
              <YAxis tick={{ fontSize:11, fill:'#8C8474' }} allowDecimals={false} />
              <Tooltip content={<Tip />} />
              <Bar dataKey="count" name="Productos" radius={[6,6,0,0]}>
                {mensualData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Filtros */}
      <div className="venc-filtros">
        {FILTROS.map(f => (
          <button
            key={f.key}
            className={`venc-filtro-btn${filtro === f.key ? ' active' : ''}`}
            onClick={() => setFiltro(f.key)}
            style={filtro === f.key && f.color ? { borderColor: f.color, color: f.color, background: urgencyBg(f.dias ?? 999) } : {}}
          >
            {f.label}
            <span className="venc-filtro-count">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0
        ? <div className="page-empty">
            <span className="material-symbols-outlined" style={{ fontSize:40, color:'#4DD3C8' }}>event_available</span>
            <p>No hay productos en esta categoría.</p>
          </div>
        : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Invima</th>
                  <th>Laboratorio</th>
                  <th style={{ textAlign:'right' }}>Stock</th>
                  <th>Vencimiento</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const color = urgencyColor(p.diasRestantes)
                  const bg    = urgencyBg(p.diasRestantes)
                  return (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.nombre}</strong>
                        {p.codigo && <small style={{ display:'block', color:'#8C8474', fontSize:11 }}>{p.codigo}</small>}
                      </td>
                      <td>
                        <span className={`invima-badge invima-${p.invimaEstado || 'vigente'}`}>
                          <span className="invima-dot" />
                          {invimaLabel(p.invimaEstado)}
                        </span>
                      </td>
                      <td style={{ color:'#6E6759' }}>{p.laboratorio || '—'}</td>
                      <td style={{ textAlign:'right', fontWeight:700 }}>{p.stock} <small style={{ color:'#8C8474' }}>{p.unidad || ''}</small></td>
                      <td style={{ fontWeight:700, color }}>{fmtDate(p.vencimiento)}</td>
                      <td>
                        <span className="venc-badge" style={{ background: bg, color, border:`1px solid ${color}22` }}>
                          {p.diasRestantes <= 0
                            ? `Vencido hace ${Math.abs(p.diasRestantes)} días`
                            : `${p.diasRestantes} día${p.diasRestantes !== 1 ? 's' : ''}`}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      }
    </div>
  )
}
