import { useState, useEffect, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, PieChart, Pie, Cell, Legend,
} from 'recharts'
import { api } from '../api/client'
import { fmtPrice } from '../utils/format'
import './Pages.css'

const CAT_COLORS = ['#00C2B5','#00837B','#00A79C','#4DD3C8','#BFEDE8','#E3D8C1','#151515','#0B5F58','#EFE6D2','#8C8474']

const KPI = ({ label, value, icon, color = '#00A79C', sub }) => (
  <div className="stat-card" style={{ borderTop: `3px solid ${color}` }}>
    <div className="stat-card-icon" style={{ background: `${color}18`, color }}>
      <span className="material-symbols-outlined">{icon}</span>
    </div>
    <div className="stat-card-value" style={{ fontSize: value?.toString().length > 10 ? 16 : 22 }}>{value}</div>
    <div className="stat-card-label">{label}</div>
    {sub && <div style={{ fontSize: 11, color: '#8C8474', marginTop: 2 }}>{sub}</div>}
  </div>
)

const Tip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'#FFFDF8', border:'1.5px solid #DCD2BC', borderRadius:10, padding:'8px 14px', fontSize:12, boxShadow:'0 4px 16px rgba(0,0,0,.1)', maxWidth:230 }}>
      {label && <p style={{ fontWeight:700, marginBottom:5, color:'#151515' }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill, fontWeight:600 }}>
          {p.name}: {currency ? fmtPrice(Number(p.value)) : `${Number(p.value).toFixed(1)}%`}
        </p>
      ))}
    </div>
  )
}

const ChartCard = ({ title, icon, children }) => (
  <div className="dash-chart-card">
    <h3 className="dash-chart-title">
      <span className="material-symbols-outlined">{icon}</span>
      {title}
    </h3>
    {children}
  </div>
)

const EMPTY_DATA = { global: null, porCategoria: [], topProductos: [], perdidas: null }

export default function Contabilidad() {
  const [data,    setData]    = useState(EMPTY_DATA)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)
  const [tab,     setTab]     = useState('resumen')

  const load = async () => {
    setLoading(true); setError(null)
    try { setData(await api.getContabilidad()) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const { global: g, porCategoria, topProductos, perdidas } = data

  // Gráfica de distribución de ganancia potencial por categoría
  const pieDatos = useMemo(() =>
    porCategoria.filter(c => Number(c.gananciaPotencial) > 0)
      .map(c => ({ name: c.categoria, value: Math.round(Number(c.gananciaPotencial)) })),
    [porCategoria]
  )

  if (loading) return (
    <div className="page-empty">
      <span className="material-symbols-outlined spin" style={{ fontSize:36 }}>progress_activity</span>
      <p>Calculando datos financieros...</p>
    </div>
  )

  if (error) return (
    <div className="page-section page-contabilidad">
      <div className="page-empty" style={{ color:'#dc2626' }}>
        <span className="material-symbols-outlined" style={{ fontSize:36 }}>error</span>
        <p>Error: {error}</p>
        <button className="btn btn-primary" onClick={load}>Reintentar</button>
      </div>
    </div>
  )

  const valorCosto        = Number(g?.valorCosto        || 0)
  const valorVenta        = Number(g?.valorVenta        || 0)
  const gananciaPotencial = Number(g?.gananciaPotencial || 0)
  const margenPromedio    = Number(g?.margenPromedio    || 0)
  const perdidaVencidos   = Number(perdidas?.perdidaVencidos  || 0)
  const perdidaFaltantes  = Number(perdidas?.perdidaFaltantes || 0)

  return (
    <div className="page-section page-contabilidad">
      <div className="page-section-header">
        <div>
          <h2 className="page-section-title">Contabilidad</h2>
          <span className="page-section-sub">Análisis de ganancias, márgenes y pérdidas estimadas</span>
        </div>
        <button className="btn btn-light" onClick={load}>
          <span className="material-symbols-outlined">refresh</span>
          Actualizar
        </button>
      </div>

      {/* ── Tabs ── */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        {[
          { key:'resumen',    label:'Resumen general',   icon:'dashboard' },
          { key:'categorias', label:'Por categoría',     icon:'category' },
          { key:'productos',  label:'Top productos',     icon:'emoji_events' },
          { key:'perdidas',   label:'Pérdidas estimadas',icon:'trending_down' },
        ].map(t => (
          <button
            key={t.key}
            className={`venc-filtro-btn${tab === t.key ? ' active' : ''}`}
            onClick={() => setTab(t.key)}
            style={tab === t.key ? { borderColor:'#00837B', color:'#00837B', background:'#EFE6D2' } : {}}
          >
            <span className="material-symbols-outlined" style={{ fontSize:16 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* ══ Tab: Resumen general ══ */}
      {tab === 'resumen' && (
        <>
          <div className="stats-row">
            <KPI label="Valor inventario (costo)"  value={fmtPrice(valorCosto)}        icon="price_check"      color="#00A79C" sub="Lo que pagamos" />
            <KPI label="Valor inventario (venta)"  value={fmtPrice(valorVenta)}        icon="store"            color="#00A79C" sub="Lo que podemos vender" />
            <KPI label="Ganancia bruta potencial"  value={fmtPrice(gananciaPotencial)} icon="trending_up"      color="#00C2B5" sub="Si se vende todo el stock" />
            <KPI label="Margen bruto promedio"     value={`${margenPromedio.toFixed(1)}%`} icon="percent"     color="#00A79C" sub="Ponderado por valor" />
            <KPI label="Pérdidas por vencidos"     value={fmtPrice(perdidaVencidos)}   icon="event_busy"       color="#dc2626" sub={`${perdidas?.productosVencidos || 0} productos`} />
            <KPI label="Pérdidas por agotados"     value={fmtPrice(perdidaFaltantes)}  icon="remove_shopping_cart" color="#00837B" sub={`${perdidas?.productosAgotados || 0} productos`} />
          </div>

          <div className="contab-row-a">
            <ChartCard title="Ganancia bruta potencial por categoría" icon="bar_chart">
              {porCategoria.length === 0
                ? <div className="dash-empty">Sin datos — registra precios de costo en los productos.</div>
                : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={porCategoria.map(c => ({ name: c.categoria, ganancia: Math.round(Number(c.gananciaPotencial)) }))}
                      margin={{ top:4, right:8, left:4, bottom:40 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFE8D8" />
                      <XAxis dataKey="name" tick={{ fontSize:11, fill:'#6E6759' }} angle={-25} textAnchor="end" interval={0} />
                      <YAxis tick={{ fontSize:10, fill:'#8C8474' }}
                        tickFormatter={v => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                      <Tooltip content={<Tip currency />} />
                      <Bar dataKey="ganancia" name="Ganancia potencial" radius={[6,6,0,0]}>
                        {porCategoria.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )
              }
            </ChartCard>

            <ChartCard title="Distribución de ganancia por categoría" icon="pie_chart">
              {pieDatos.length === 0
                ? <div className="dash-empty">Sin datos.</div>
                : (
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie data={pieDatos} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" outerRadius={88} paddingAngle={2}
                        label={({ percent }) => percent > 0.06 ? `${(percent*100).toFixed(0)}%` : ''}
                        labelLine={false}>
                        {pieDatos.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                      </Pie>
                      <Tooltip content={<Tip currency />} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )
              }
            </ChartCard>
          </div>

          {/* Comparación costo vs venta por categoría */}
          <ChartCard title="Comparación: valor a costo vs valor a precio de venta" icon="compare_arrows">
            {porCategoria.length === 0
              ? <div className="dash-empty">Sin datos.</div>
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={porCategoria.map(c => ({
                      name:   c.categoria,
                      Costo:  Math.round(Number(c.valorCosto)),
                      Venta:  Math.round(Number(c.valorVenta)),
                    }))}
                    margin={{ top:4, right:8, left:4, bottom:40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE8D8" />
                    <XAxis dataKey="name" tick={{ fontSize:11, fill:'#6E6759' }} angle={-25} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize:10, fill:'#8C8474' }}
                      tickFormatter={v => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                    <Tooltip content={<Tip currency />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
                    <Bar dataKey="Costo" fill="#DCD2BC" radius={[4,4,0,0]} />
                    <Bar dataKey="Venta" fill="#00A79C" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              )
            }
          </ChartCard>
        </>
      )}

      {/* ══ Tab: Por categoría ══ */}
      {tab === 'categorias' && (
        <>
          <ChartCard title="Margen bruto por categoría (%)" icon="percent">
            {porCategoria.length === 0
              ? <div className="dash-empty">Sin datos — registra precios de costo.</div>
              : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={[...porCategoria].sort((a,b) => Number(b.margen) - Number(a.margen))
                      .map(c => ({ name: c.categoria, margen: Number(c.margen) }))}
                    layout="vertical" margin={{ top:4, right:40, left:4, bottom:4 }}>
                    <XAxis type="number" tick={{ fontSize:10, fill:'#8C8474' }} unit="%" domain={[0, 100]} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize:11, fill:'#2B2B2A' }} width={120} />
                    <Tooltip formatter={v => [`${Number(v).toFixed(1)}%`, 'Margen']} />
                    <Bar dataKey="margen" name="Margen" radius={[0,6,6,0]}>
                      {[...porCategoria].sort((a,b) => Number(b.margen) - Number(a.margen)).map((c, i) => (
                        <Cell key={i} fill={Number(c.margen) > 30 ? '#22c55e' : Number(c.margen) > 15 ? '#f59e0b' : '#f43f5e'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )
            }
          </ChartCard>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th style={{ textAlign:'right' }}>Productos</th>
                  <th style={{ textAlign:'right' }}>Valor en costo</th>
                  <th style={{ textAlign:'right' }}>Valor en venta</th>
                  <th style={{ textAlign:'right' }}>Ganancia potencial</th>
                  <th style={{ textAlign:'right' }}>Margen</th>
                </tr>
              </thead>
              <tbody>
                {porCategoria.map((c, i) => {
                  const m = Number(c.margen)
                  return (
                    <tr key={c.categoria}>
                      <td>
                        <span style={{ display:'inline-flex', alignItems:'center', gap:8 }}>
                          <span style={{ width:10, height:10, borderRadius:'50%', background: CAT_COLORS[i % CAT_COLORS.length], display:'inline-block', flexShrink:0 }} />
                          <strong>{c.categoria}</strong>
                        </span>
                      </td>
                      <td style={{ textAlign:'right', color:'#6E6759' }}>{c.total}</td>
                      <td style={{ textAlign:'right', color:'#6E6759' }}>{fmtPrice(Number(c.valorCosto))}</td>
                      <td style={{ textAlign:'right', color:'#00A79C', fontWeight:700 }}>{fmtPrice(Number(c.valorVenta))}</td>
                      <td style={{ textAlign:'right', color:'#22c55e', fontWeight:700 }}>{fmtPrice(Number(c.gananciaPotencial))}</td>
                      <td style={{ textAlign:'right' }}>
                        <span style={{
                          display:'inline-flex', padding:'3px 10px', borderRadius:999,
                          fontSize:12, fontWeight:800,
                          background: m > 30 ? '#EAF6E4' : m > 15 ? '#FFF7E0' : '#FDECEA',
                          color:      m > 30 ? '#16a34a' : m > 15 ? '#d97706' : '#dc2626',
                        }}>
                          {m.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ══ Tab: Top productos ══ */}
      {tab === 'productos' && (
        <>
          {topProductos.length === 0
            ? (
              <div className="page-empty" style={{ background:'#FAF6EC', borderRadius:16, border:'2px dashed #DCD2BC' }}>
                <span className="material-symbols-outlined" style={{ fontSize:40, color:'#4DD3C8' }}>price_check</span>
                <p style={{ fontWeight:700, color:'#6E6759' }}>Sin datos de rentabilidad</p>
                <p style={{ color:'#8C8474', fontSize:13 }}>Registra el <strong>precio de costo</strong> en los productos para ver el ranking de rentabilidad.</p>
              </div>
            ) : (
              <>
                <ChartCard title="Top productos por ganancia potencial total" icon="emoji_events">
                  <ResponsiveContainer width="100%" height={Math.max(180, topProductos.length * 32)}>
                    <BarChart
                      data={topProductos.map(p => ({
                        name:     p.nombre.length > 24 ? p.nombre.slice(0,23)+'…' : p.nombre,
                        ganancia: Math.round(Number(p.gananciaPotencial)),
                      }))}
                      layout="vertical" margin={{ top:4, right:16, left:4, bottom:4 }}>
                      <XAxis type="number" tick={{ fontSize:10, fill:'#8C8474' }}
                        tickFormatter={v => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize:11, fill:'#2B2B2A' }} width={160} />
                      <Tooltip content={<Tip currency />} />
                      <Bar dataKey="ganancia" name="Ganancia potencial" radius={[0,6,6,0]}>
                        {topProductos.map((_, i) => (
                          <Cell key={i} fill={`hsl(${270 - i * 15}, 72%, ${52 + i * 2}%)`} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartCard>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Producto</th>
                        <th>Categoría</th>
                        <th style={{ textAlign:'right' }}>Stock</th>
                        <th style={{ textAlign:'right' }}>Precio costo</th>
                        <th style={{ textAlign:'right' }}>Precio venta</th>
                        <th style={{ textAlign:'right' }}>Margen unit.</th>
                        <th style={{ textAlign:'right' }}>Margen %</th>
                        <th style={{ textAlign:'right' }}>Ganancia total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topProductos.map((p, i) => {
                        const m = Number(p.margenPct)
                        return (
                          <tr key={i}>
                            <td style={{ color:'#8C8474', fontWeight:700 }}>#{i+1}</td>
                            <td><strong>{p.nombre}</strong></td>
                            <td><span className="cat-badge">{p.categoria}</span></td>
                            <td style={{ textAlign:'right', color:'#6E6759' }}>{p.stock}</td>
                            <td style={{ textAlign:'right', color:'#6E6759' }}>{fmtPrice(Number(p.precioCosto))}</td>
                            <td style={{ textAlign:'right', color:'#00A79C', fontWeight:700 }}>{fmtPrice(Number(p.precio))}</td>
                            <td style={{ textAlign:'right', color:'#22c55e', fontWeight:700 }}>{fmtPrice(Number(p.margenUnit))}</td>
                            <td style={{ textAlign:'right' }}>
                              <span style={{
                                display:'inline-flex', padding:'3px 10px', borderRadius:999,
                                fontSize:12, fontWeight:800,
                                background: m > 30 ? '#EAF6E4' : m > 15 ? '#FFF7E0' : '#FDECEA',
                                color:      m > 30 ? '#16a34a' : m > 15 ? '#d97706' : '#dc2626',
                              }}>
                                {m.toFixed(1)}%
                              </span>
                            </td>
                            <td style={{ textAlign:'right', fontWeight:800, color:'#151515' }}>
                              {fmtPrice(Number(p.gananciaPotencial))}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )
          }
        </>
      )}

      {/* ══ Tab: Pérdidas estimadas ══ */}
      {tab === 'perdidas' && (
        <>
          <div className="contab-row-b">
            <div className="dash-chart-card" style={{ borderLeft:'4px solid #f43f5e' }}>
              <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                <span className="material-symbols-outlined" style={{ fontSize:36, color:'#f43f5e' }}>event_busy</span>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#8C8474', textTransform:'uppercase', letterSpacing:'.06em' }}>
                    Pérdida estimada — Productos vencidos
                  </div>
                  <div style={{ fontSize:28, fontWeight:900, color:'#f43f5e', fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
                    {fmtPrice(perdidaVencidos)}
                  </div>
                  <div style={{ fontSize:12, color:'#8C8474', marginTop:4 }}>
                    {perdidas?.productosVencidos || 0} producto{perdidas?.productosVencidos !== 1 ? 's' : ''} vencidos aún en stock
                  </div>
                </div>
              </div>
            </div>

            <div className="dash-chart-card" style={{ borderLeft:'4px solid #00837B' }}>
              <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                <span className="material-symbols-outlined" style={{ fontSize:36, color:'#00837B' }}>remove_shopping_cart</span>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#8C8474', textTransform:'uppercase', letterSpacing:'.06em' }}>
                    Pérdida estimada — Productos agotados
                  </div>
                  <div style={{ fontSize:28, fontWeight:900, color:'#00837B', fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
                    {fmtPrice(perdidaFaltantes)}
                  </div>
                  <div style={{ fontSize:12, color:'#8C8474', marginTop:4 }}>
                    Valor de reposición mínima de {perdidas?.productosAgotados || 0} producto{perdidas?.productosAgotados !== 1 ? 's' : ''} agotados
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="dash-chart-card">
            <h3 className="dash-chart-title">
              <span className="material-symbols-outlined">info</span>
              ¿Cómo se calculan las pérdidas?
            </h3>
            <div style={{ display:'flex', flexDirection:'column', gap:12, fontSize:13, color:'#4A463D' }}>
              <div style={{ display:'flex', gap:12, alignItems:'flex-start' }}>
                <span className="material-symbols-outlined" style={{ color:'#f43f5e', fontSize:18, flexShrink:0 }}>event_busy</span>
                <div>
                  <strong>Vencidos:</strong> <code>SUM(stock × precioCosto)</code> para productos con fecha de vencimiento ya superada.
                  Representa el valor a costo del inventario que no puede venderse.
                </div>
              </div>
              <div style={{ display:'flex', gap:12, alignItems:'flex-start' }}>
                <span className="material-symbols-outlined" style={{ color:'#00837B', fontSize:18, flexShrink:0 }}>remove_shopping_cart</span>
                <div>
                  <strong>Agotados:</strong> <code>SUM(stockMínimo × precioCosto)</code> para productos con stock = 0.
                  Representa cuánto costaría reponer los productos agotados al mínimo requerido.
                </div>
              </div>
              <div style={{ display:'flex', gap:12, alignItems:'flex-start', background:'#FFF7E0', padding:'10px 14px', borderRadius:10, border:'1px solid #fde68a' }}>
                <span className="material-symbols-outlined" style={{ color:'#d97706', fontSize:18, flexShrink:0 }}>warning</span>
                <div>
                  <strong>Nota:</strong> Los valores de pérdida son estimados y dependen de que el <strong>precio de costo</strong> esté correctamente registrado en cada producto.
                  Actualízalos desde el formulario de edición del producto.
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
