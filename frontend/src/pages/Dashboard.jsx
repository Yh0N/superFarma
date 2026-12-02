import { useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area, CartesianGrid,
  RadialBarChart, RadialBar,
} from 'recharts'
import { getStatus } from '../utils/status'
import { fmtPrice } from '../utils/format'
import './Pages.css'

const STATUS_COLOR = { ok: '#22c55e', low: '#f59e0b', out: '#f43f5e', expired: '#00837B' }
const STATUS_LABEL = { ok: 'Normal', low: 'Stock bajo', out: 'Sin stock', expired: 'Vencido/pronto' }
const CAT_COLORS   = ['#00C2B5','#00837B','#00A79C','#4DD3C8','#BFEDE8','#E3D8C1','#151515','#0B5F58','#EFE6D2','#8C8474']

const Tip = ({ active, payload, label, currency }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:'#FFFDF8', border:'1.5px solid #DCD2BC', borderRadius:12, padding:'10px 14px', fontSize:12, boxShadow:'0 4px 16px rgba(0,0,0,.1)', maxWidth:220 }}>
      {label && <p style={{ fontWeight:700, marginBottom:6, color:'#151515' }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || p.fill, fontWeight:600 }}>
          {p.name}: {currency ? fmtPrice(p.value) : p.value}
        </p>
      ))}
    </div>
  )
}

const ChartCard = ({ title, icon, children, style }) => (
  <div className="dash-chart-card" style={style}>
    <h3 className="dash-chart-title">
      <span className="material-symbols-outlined">{icon}</span>
      {title}
    </h3>
    {children}
  </div>
)

export default function Dashboard({ products, stats, movResumen = [] }) {

  /* ── computed data ── */
  const statusData = useMemo(() => {
    const counts = { ok: 0, low: 0, out: 0, expired: 0 }
    for (const p of products) counts[getStatus(p)]++
    return Object.entries(counts)
      .map(([k, v]) => ({ name: STATUS_LABEL[k], value: v, color: STATUS_COLOR[k] }))
      .filter(d => d.value > 0)
  }, [products])

  const catData = useMemo(() => {
    const map = {}
    for (const p of products) map[p.categoria] = (map[p.categoria] || 0) + 1
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([name, value]) => ({ name, value }))
  }, [products])

  // Valor del inventario por categoría (stock × precio)
  const catValorData = useMemo(() => {
    const map = {}
    for (const p of products) {
      const v = p.stock * (p.precio || 0)
      map[p.categoria] = (map[p.categoria] || 0) + v
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1]).slice(0, 7)
      .map(([name, value]) => ({ name, value: Math.round(value) }))
  }, [products])

  // Top 10 productos por valor
  const topValorData = useMemo(() =>
    [...products]
      .map(p => ({ name: p.nombre.length > 22 ? p.nombre.slice(0,21)+'…' : p.nombre, valor: Math.round(p.stock * (p.precio || 0)) }))
      .filter(p => p.valor > 0)
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 10),
    [products]
  )

  const topLow = useMemo(() =>
    products.filter(p => getStatus(p) === 'low' || getStatus(p) === 'out')
      .sort((a, b) => a.stock - b.stock).slice(0, 6),
    [products]
  )

  const totalValor = useMemo(() =>
    products.reduce((s, p) => s + (p.stock * (p.precio || 0)), 0), [products])

  const movData = movResumen.map(r => ({
    dia: r.dia?.slice(5) || '',
    Entradas: Number(r.entradas) || 0,
    Salidas:  Number(r.salidas)  || 0,
  }))

  // Salud del inventario (% productos en buen estado)
  const healthPct = stats.total > 0
    ? Math.round(((stats.total - (stats.low || 0) - (stats.out || 0) - (stats.expired || 0)) / stats.total) * 100)
    : 100

  const radialData = [{ name: 'Salud', value: healthPct, fill: healthPct > 80 ? '#22c55e' : healthPct > 50 ? '#f59e0b' : '#f43f5e' }]

  return (
    <div className="page-dashboard">

      {/* ── KPI row ── */}
      <div className="stats-row">
        <div className="stat-card primary">
          <div className="stat-card-icon"><span className="material-symbols-outlined">inventory_2</span></div>
          <div className="stat-card-value">{stats.total ?? 0}</div>
          <div className="stat-card-label">Total productos</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-card-icon"><span className="material-symbols-outlined">warning</span></div>
          <div className="stat-card-value">{stats.low ?? 0}</div>
          <div className="stat-card-label">Stock bajo</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-card-icon"><span className="material-symbols-outlined">remove_shopping_cart</span></div>
          <div className="stat-card-value">{stats.out ?? 0}</div>
          <div className="stat-card-label">Sin stock</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-card-icon"><span className="material-symbols-outlined">event_busy</span></div>
          <div className="stat-card-value">{stats.expired ?? 0}</div>
          <div className="stat-card-label">Vencidos / pronto</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-card-icon"><span className="material-symbols-outlined">package_2</span></div>
          <div className="stat-card-value">{stats.totalStock ?? 0}</div>
          <div className="stat-card-label">Unidades totales</div>
        </div>
        <div className="stat-card" style={{ borderTop:'3px solid #00837B' }}>
          <div className="stat-card-icon" style={{ background:'#E6F7F5', color:'#00837B' }}>
            <span className="material-symbols-outlined">payments</span>
          </div>
          <div className="stat-card-value" style={{ fontSize:18 }}>{fmtPrice(totalValor)}</div>
          <div className="stat-card-label">Valor inventario</div>
        </div>
      </div>

      {/* ── Fila 1: Categorías + Estado + Salud ── */}
      <div className="dash-row dash-row-3">

        <ChartCard title="Productos por categoría" icon="bar_chart">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={catData} margin={{ top:4, right:8, left:-16, bottom:40 }}>
              <XAxis dataKey="name" tick={{ fontSize:11, fill:'#6E6759' }} angle={-30} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize:11, fill:'#8C8474' }} allowDecimals={false} />
              <Tooltip content={<Tip />} />
              <Bar dataKey="value" name="Productos" radius={[6,6,0,0]}>
                {catData.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Estado del inventario" icon="donut_large">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="45%"
                innerRadius={50} outerRadius={78} paddingAngle={3}>
                {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip content={<Tip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Salud del inventario" icon="health_metrics">
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', paddingTop:8 }}>
            <ResponsiveContainer width="100%" height={160}>
              <RadialBarChart cx="50%" cy="80%" innerRadius="60%" outerRadius="95%"
                startAngle={180} endAngle={0} data={radialData}>
                <RadialBar dataKey="value" background={{ fill:'#EFE8D8' }} cornerRadius={8} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div style={{ marginTop:-24, textAlign:'center' }}>
              <div style={{ fontSize:32, fontWeight:900, color: radialData[0].fill, fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
                {healthPct}%
              </div>
              <div style={{ fontSize:11, color:'#8C8474', fontWeight:600 }}>
                {healthPct > 80 ? '¡Buen estado!' : healthPct > 50 ? 'Atención requerida' : 'Estado crítico'}
              </div>
            </div>
            <div style={{ display:'flex', gap:12, marginTop:16, fontSize:11 }}>
              {statusData.map(s => (
                <div key={s.name} style={{ display:'flex', alignItems:'center', gap:4 }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:s.color }} />
                  <span style={{ color:'#6E6759', fontWeight:600 }}>{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

      </div>

      {/* ── Fila 2: Valor por categoría + Top 10 por valor ── */}
      <div className="dash-row dash-row-2a">

        <ChartCard title="Valor en stock por categoría" icon="pie_chart">
          {catValorData.length === 0
            ? <div className="dash-empty">Sin datos de precio.</div>
            : (
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie data={catValorData} dataKey="value" nameKey="name"
                    cx="50%" cy="50%" outerRadius={88} paddingAngle={2}
                    label={({ name, percent }) => percent > 0.05 ? `${(percent*100).toFixed(0)}%` : ''}
                    labelLine={false}>
                    {catValorData.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                  </Pie>
                  <Tooltip content={<Tip currency />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
                </PieChart>
              </ResponsiveContainer>
            )
          }
        </ChartCard>

        <ChartCard title="Top 10 productos por valor en stock" icon="emoji_events">
          {topValorData.length === 0
            ? <div className="dash-empty">Sin datos de precio registrados.</div>
            : (
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={topValorData} layout="vertical" margin={{ top:4, right:16, left:4, bottom:4 }}>
                  <XAxis type="number" tick={{ fontSize:10, fill:'#8C8474' }}
                    tickFormatter={v => v >= 1000000 ? `${(v/1000000).toFixed(1)}M` : v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize:11, fill:'#2B2B2A' }} width={130} />
                  <Tooltip content={<Tip currency />} />
                  <Bar dataKey="valor" name="Valor" radius={[0,6,6,0]}>
                    {topValorData.map((_, i) => (
                      <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )
          }
        </ChartCard>

      </div>

      {/* ── Fila 3: Movimientos + Atención ── */}
      <div className="dash-row dash-row-2b">

        <ChartCard title="Movimientos de stock — últimos 30 días" icon="show_chart">
          {movData.length === 0
            ? <div className="dash-empty">Sin movimientos registrados aún.</div>
            : (
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={movData} margin={{ top:4, right:8, left:-16, bottom:0 }}>
                  <defs>
                    <linearGradient id="gEnt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gSal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#f43f5e" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE8D8" />
                  <XAxis dataKey="dia" tick={{ fontSize:10, fill:'#8C8474' }} />
                  <YAxis tick={{ fontSize:10, fill:'#8C8474' }} allowDecimals={false} />
                  <Tooltip content={<Tip />} />
                  <Area type="monotone" dataKey="Entradas" stroke="#22c55e" fill="url(#gEnt)" strokeWidth={2} />
                  <Area type="monotone" dataKey="Salidas"  stroke="#f43f5e" fill="url(#gSal)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )
          }
        </ChartCard>

        <ChartCard title="Requieren atención urgente" icon="priority_high">
          {topLow.length === 0
            ? <div className="dash-empty" style={{ color:'#22c55e' }}>
                <span className="material-symbols-outlined" style={{ fontSize:28 }}>check_circle</span>
                Todo en buen estado.
              </div>
            : (
              <div className="dash-low-list">
                {topLow.map(p => {
                  const st = getStatus(p)
                  const pct = p.stockMin > 0 ? Math.min(100, Math.round((p.stock / p.stockMin) * 100)) : 0
                  return (
                    <div key={p.id} className="dash-low-item">
                      <div className="dash-low-info">
                        <span className="dash-low-name">{p.nombre}</span>
                        <span className="dash-low-cat">{p.categoria}</span>
                      </div>
                      <div className="dash-low-stock">
                        <div className="dash-low-bar-wrap">
                          <div className="dash-low-bar" style={{ width:`${pct}%`, background: st === 'out' ? '#f43f5e' : '#f59e0b' }} />
                        </div>
                        <span className={`dash-low-qty ${st === 'out' ? 'qty-out' : 'qty-low'}`}>
                          {p.stock}/{p.stockMin}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          }
        </ChartCard>

      </div>
    </div>
  )
}
