import { useState, useRef } from 'react'
import { showGlobalToast } from '../components/Common/Toast'
import { getSecciones, getSlots } from '../utils/muebles'
import './Pages.css'

const COLUMNAS_MAPA = {
  nombre: ['nombre', 'name', 'producto', 'medicamento', 'descripcion', 'descripcion_producto'],
  precio: ['precio', 'price', 'valor', 'precio_venta', 'precio_publico', 'pvp', 'valor_venta', 'precio_unitario'],
  precioCosto: ['precio_costo', 'costo', 'coste', 'valor_costo', 'precio_compra'],
  mueble: ['mueble', 'estante', 'vitrina', 'ubicacion_mueble', 'mueble_ubicacion', 'nombre_mueble'],
  nivel: ['nivel', 'seccion', 'nivel_seccion', 'repisa', 'cajon', 'ubicacion_nivel', 'seccion_mueble', 'nivel_mueble', 'posicion'],
  codigo: ['codigo', 'code', 'barcode', 'ean', 'cod', 'codigo_barras', 'sku', 'referencia'],
  stock: ['stock', 'cantidad', 'cant', 'qty', 'quantity', 'existencias', 'unidades', 'stock_actual', 'cantidad_disponible'],
  concentracion: ['concentracion', 'concentracion_mg', 'concentracion_gr', 'dosis'],
  presentacion: ['presentacion', 'presentacion_comercial', 'forma_farmaceutica', 'forma', 'tipo_presentacion'],
  laboratorio: ['laboratorio', 'lab', 'marca', 'brand'],
  internacional: ['internacional', 'intl', 'es_internacional'],
  invimaEstado: ['invima', 'estado_invima', 'invima_estado', 'vige', 'tram', 'venc', 'estado_registro'],
  registroInvima: ['registro_invima', 'invima_registro', 'reg_invima', 'numero_registro_invima', 'num_reg_invima'],
  registroSanitario: ['registro_sanitario', 'reg_sanitario', 'numero_registro_sanitario'],
  lote: ['lote', 'lot', 'lote_fabricacion', 'n_lote', 'numero_lote'],
  fechaIngreso: ['fecha_ingreso', 'fecha_ingreso_drogueria', 'ingreso', 'fecha_recepcion', 'fecha_de_ingreso'],
  numeroFactura: ['numero_factura', 'factura', 'n_factura', 'no_factura', 'n_fac', 'num_factura', 'nro_factura', 'no_fac'],
  stockMin: ['stockmin', 'stock_min', 'minimo', 'min', 'stock_minimo', 'cantidad_minima'],
  vencimiento: ['vencimiento', 'vence', 'expiry', 'expiration', 'fecha_vencimiento', 'fecha_de_vencimiento', 'fecha_venc'],
  unidad: ['unidad', 'unit', 'unidad_medida', 'um'],
  ubicacion: ['ubicacion', 'location', 'lugar', 'ubicacion_notas', 'notas_ubicacion', 'observaciones'],
}

const CAMPO_LABELS = {
  nombre: 'Nombre',
  precio: 'Precio venta',
  precioCosto: 'Precio costo',
  mueble: 'Mueble',
  nivel: 'Nivel / sección',
  codigo: 'Código',
  stock: 'Stock',
  concentracion: 'Concentración',
  presentacion: 'Presentación',
  laboratorio: 'Laboratorio',
  internacional: 'Internacional',
  invimaEstado: 'Estado Invima',
  registroInvima: 'Registro Invima',
  registroSanitario: 'Registro sanitario',
  lote: 'Lote',
  fechaIngreso: 'Fecha de ingreso',
  numeroFactura: 'N° factura',
  stockMin: 'Stock mínimo',
  vencimiento: 'Vencimiento',
  unidad: 'Unidad',
  ubicacion: 'Ubicación / notas',
}

const normKey = (s) =>
  String(s ?? '')
    .trim()
    .replace(/([a-z0-9])([A-ZÁÉÍÓÚÜÑ])/g, '$1_$2')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')

const normTxt = (s) =>
  String(s ?? '').toLowerCase().trim()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')

function detectarColumna(headers, campo) {
  const aliases = (COLUMNAS_MAPA[campo] || [campo]).map(normKey)
  return headers.find(h => aliases.includes(normKey(h)))
}

function extraerTabla(ws) {
  const matrix = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '', blankrows: true })
  if (!matrix.length) return { headers: [], rows: [], headerRow: 0 }

  const conocidos = new Set(Object.values(COLUMNAS_MAPA).flat().map(normKey))
  let headerIdx = 0
  let mejor = 0
  for (let i = 0; i < Math.min(matrix.length, 20); i++) {
    const score = matrix[i].reduce((n, c) => n + (conocidos.has(normKey(c)) ? 1 : 0), 0)
    if (score > mejor) { mejor = score; headerIdx = i }
  }
  if (mejor < 2) {
    const first = matrix.findIndex(r => r.some(c => String(c ?? '').trim() !== ''))
    headerIdx = first >= 0 ? first : 0
  }

  const headerRow = matrix[headerIdx] || []
  const headers = []
  const columnas = []
  const usados = new Set()
  headerRow.forEach((h, i) => {
    const label = String(h ?? '').trim()
    if (!label) return
    let key = label
    let n = 2
    while (usados.has(key)) key = `${label} ${n++}`
    usados.add(key)
    headers.push(key)
    columnas.push(i)
  })

  const rows = matrix.slice(headerIdx + 1)
    .filter(r => r.some(c => String(c ?? '').trim() !== '' || c instanceof Date))
    .map(r => {
      const obj = {}
      headers.forEach((h, j) => { obj[h] = r[columnas[j]] ?? '' })
      return obj
    })

  return { headers, rows, headerRow: headerIdx + 1 }
}

const textoCelda = (v) => {
  if (v instanceof Date) return v.toLocaleDateString('es-CO')
  return String(v ?? '').trim()
}

function parsearFecha(val) {
  if (!val) return ''
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  const s = String(val).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const parts = s.split(/[\/\-\.]/)
  if (parts.length === 3) {
    const [a, b, c] = parts
    if (a.length === 4) return `${a}-${b.padStart(2, '0')}-${c.padStart(2, '0')}`
    return `${c}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`
  }
  return ''
}

// Convierte "1500", "$1.500", "1.500,50", "1,500.50" a número
function parsePrecio(val) {
  if (val === null || val === undefined || val === '') return 0
  if (typeof val === 'number') return val
  let s = String(val).trim().replace(/[^\d.,-]/g, '')
  if (!s) return 0
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.')
      ? s.replace(/\./g, '').replace(',', '.')
      : s.replace(/,/g, '')
  } else if (s.includes(',')) {
    const parts = s.split(',')
    s = (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3)
      ? s.replace(/,/g, '')
      : s.replace(',', '.')
  } else if (s.includes('.')) {
    const parts = s.split('.')
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      s = s.replace(/\./g, '')
    }
  }
  const n = Number(s)
  return isNaN(n) ? 0 : n
}

function resolverMueble(muebles, valor) {
  const v = normTxt(valor)
  if (!v) return null
  return muebles.find(m => normTxt(m.nombre) === v)
    || muebles.find(m => normTxt(m.nombre).startsWith(v))
    || muebles.find(m => normTxt(m.nombre).includes(v))
    || null
}

function resolverSeccion(mueble, valor) {
  const tipo = mueble.tipo
  const secciones = getSecciones(mueble)
  if (tipo === 'bodega' || secciones === 0) return { seccion: null, ok: true }
  const raw = normTxt(valor)
  if (!raw) return { seccion: null, ok: false }
  const slots = getSlots(tipo, secciones)
  const idx = slots.findIndex(s => normTxt(s) === raw)
  if (idx >= 0) return { seccion: idx + 1, ok: true }
  const num = Number((raw.match(/\d+/) || [])[0])
  if (num >= 1 && num <= secciones) return { seccion: num, ok: true }
  return { seccion: null, ok: false }
}

const EJEMPLOS = [
  { Nombre: 'Acetaminofén 500 mg', Precio: 1500, Mueble: 'Vitrina centro', Nivel: 'Nivel 2', 'Código': 'MED-001', Stock: 50, 'Concentración': '500 mg', 'Presentación': 'Tabletas', Laboratorio: 'Genfar', Internacional: 'NO' },
  { Nombre: 'Ibuprofeno 400 mg', Precio: 1800, Mueble: 'Estante 1', Nivel: 'Repisa 2', 'Código': 'MED-002', Stock: 30, 'Concentración': '400 mg', 'Presentación': 'Tabletas', Laboratorio: 'Bayer', Internacional: 'NO' },
  { Nombre: 'Losartán 50 mg', Precio: 2500, Mueble: 'Vitrina ancha 1', Nivel: 'Nivel 4', 'Código': 'MED-003', Stock: 20, 'Concentración': '50 mg', 'Presentación': 'Tabletas', Laboratorio: 'Tecnoquímicas', Internacional: 'SI' },
]

export default function ImportarExcel({ onImport, muebles = [] }) {
  const [preview,   setPreview]   = useState(null)
  const [mapping,   setMapping]   = useState({})
  const [importing, setImporting] = useState(false)
  const [drag,      setDrag]      = useState(false)
  const [result,    setResult]    = useState(null)
  const [actualizar, setActualizar] = useState(true)
  const fileRef = useRef()

  const leerArchivo = (file) => {
    if (typeof XLSX === 'undefined') return alert('XLSX no disponible')
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const { headers, rows, headerRow } = extraerTabla(ws)
        if (!rows.length) return alert('El archivo no tiene filas de datos')
        const autoMap = {}
        for (const campo of Object.keys(COLUMNAS_MAPA)) {
          const col = detectarColumna(headers, campo)
          if (col) autoMap[campo] = col
        }
        setMapping(autoMap)
        setPreview({ rows, headers, filename: file.name, headerRow })
        setResult(null)
      } catch (err) {
        alert('No se pudo leer el archivo: ' + (err.message || err))
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const handleDrop = (e) => {
    e.preventDefault(); setDrag(false)
    const f = e.dataTransfer.files[0]
    if (f) leerArchivo(f)
  }

  const handleImport = async () => {
    if (!preview) return
    setImporting(true)
    setResult(null)

    const productos = []
    const errores = []

    preview.rows.forEach((row, i) => {
      const fila = (preview.headerRow || 1) + i + 1
      const get = (campo) => (mapping[campo] ? row[mapping[campo]] : '')
      const nombre = String(get('nombre') ?? '').trim().replace(/\s+/g, ' ')
      const precio = parsePrecio(get('precio'))
      const mueble = resolverMueble(muebles, get('mueble'))

      if (!nombre) { errores.push(`Fila ${fila}: falta el nombre`); return }
      if (!precio || precio <= 0) { errores.push(`Fila ${fila} (${nombre}): precio inválido`); return }
      if (!mueble) {
        errores.push(`Fila ${fila} (${nombre}): mueble "${String(get('mueble') || '').trim() || 'vacío'}" no existe`)
        return
      }
      const { seccion, ok } = resolverSeccion(mueble, get('nivel'))
      if (!ok) {
        errores.push(`Fila ${fila} (${nombre}): nivel "${String(get('nivel') || '').trim() || 'vacío'}" inválido para ${mueble.nombre}`)
        return
      }

      const intl = String(get('internacional') ?? '').trim()
      const invimaRaw = normTxt(get('invimaEstado'))
      const invimaEstado = invimaRaw.includes('venc')
        ? 'vencido'
        : invimaRaw.includes('tram')
          ? 'tramite'
          : 'vigente'

      productos.push({
        nombre,
        codigo: String(get('codigo') ?? '').trim() || undefined,
        laboratorio: String(get('laboratorio') ?? '').trim(),
        invimaEstado,
        registroInvima: String(get('registroInvima') ?? '').trim(),
        registroSanitario: String(get('registroSanitario') ?? '').trim(),
        lote: String(get('lote') ?? '').trim(),
        presentacion: String(get('presentacion') ?? '').trim(),
        concentracion: String(get('concentracion') ?? '').trim(),
        fechaIngreso: parsearFecha(get('fechaIngreso')),
        numeroFactura: String(get('numeroFactura') ?? '').trim(),
        stock: mapping.stock ? parsePrecio(get('stock')) : 0,
        stockMin: mapping.stockMin ? parsePrecio(get('stockMin')) || 5 : 5,
        precio,
        precioCosto: mapping.precioCosto ? parsePrecio(get('precioCosto')) : 0,
        vencimiento: parsearFecha(get('vencimiento')),
        unidad: get('unidad') ? String(get('unidad')).trim() : 'Unidad',
        ubicacion: String(get('ubicacion') ?? '').trim(),
        muebleId: mueble.id,
        seccion,
        internacional: /^(si|s|1|true|x|yes)$/i.test(intl),
      })
    })

    try {
      const res = productos.length
        ? await onImport(productos, { actualizarExistentes: actualizar })
        : { creados: 0, actualizados: 0, errores: 0 }
      const totalErrores = (res.errores || 0) + errores.length
      const detalle = [...errores, ...(res.detalle || [])]
      setResult({
        creados: res.creados || 0,
        actualizados: res.actualizados || 0,
        errores: totalErrores,
        detalle,
      })
      showGlobalToast(
        `Nuevos: ${res.creados || 0} · Actualizados: ${res.actualizados || 0} · Errores: ${totalErrores}`,
        totalErrores === 0 ? 'success' : 'info'
      )
    } catch (err) {
      showGlobalToast(err.message, 'error')
    } finally { setImporting(false) }
  }

  const descargarPlantilla = () => {
    if (typeof XLSX === 'undefined') return alert('XLSX no disponible')
    const wb = XLSX.utils.book_new()

    const ws = XLSX.utils.json_to_sheet(EJEMPLOS)
    ws['!cols'] = [26, 10, 18, 14, 12, 8, 14, 14, 16, 14].map(w => ({ wch: w }))
    XLSX.utils.book_append_sheet(wb, ws, 'Productos')

    const filasMuebles = muebles.map((m) => {
      const slots = getSlots(m.tipo, getSecciones(m))
      return {
        Mueble: m.nombre,
        Tipo: m.tipo,
        'Niveles válidos': slots.length ? [...slots].reverse().join(', ') : '(sin nivel)',
      }
    })
    const wsMuebles = XLSX.utils.json_to_sheet(filasMuebles.length ? filasMuebles : [{ Mueble: '', Tipo: '', 'Niveles válidos': '' }])
    wsMuebles['!cols'] = [{ wch: 22 }, { wch: 12 }, { wch: 70 }]
    XLSX.utils.book_append_sheet(wb, wsMuebles, 'Muebles y niveles')

    const instrucciones = [
      { Campo: 'Nombre', Detalle: 'Obligatorio. Nombre del medicamento.' },
      { Campo: 'Precio', Detalle: 'Obligatorio. Precio de venta. Acepta 1500, $1.500 o 1.500,50.' },
      { Campo: 'Mueble', Detalle: 'Obligatorio. Debe coincidir con un mueble de la hoja "Muebles y niveles".' },
      { Campo: 'Nivel', Detalle: 'Obligatorio si el mueble tiene niveles. Ej: Nivel 4, Repisa 2, Cajón 1, Repisa 0.' },
      { Campo: 'Código', Detalle: 'Opcional. Código de barras / SKU.' },
      { Campo: 'Stock', Detalle: 'Opcional. Cantidad inicial (por defecto 0).' },
      { Campo: 'Concentración', Detalle: 'Opcional. Ej: 500 mg.' },
      { Campo: 'Presentación', Detalle: 'Opcional. Ej: Tabletas, Jarabe.' },
      { Campo: 'Laboratorio', Detalle: 'Opcional. Marca o laboratorio.' },
      { Campo: 'Internacional', Detalle: 'Opcional. SI o NO (por defecto NO).' },
      { Campo: '—', Detalle: 'Las filas sin nombre, precio o ubicación válida NO se importan y se reportan como error.' },
    ]
    const wsInstr = XLSX.utils.json_to_sheet(instrucciones)
    wsInstr['!cols'] = [{ wch: 16 }, { wch: 90 }]
    XLSX.utils.book_append_sheet(wb, wsInstr, 'Instrucciones')

    XLSX.writeFile(wb, 'SuperFarma_Plantilla.xlsx')
  }

  return (
    <div className="page-section page-import">
      <div className="page-section-header">
        <div>
          <h2 className="page-section-title">Importar desde Excel</h2>
          <span className="page-section-sub">Carga productos masivamente desde un archivo .xlsx o .csv</span>
        </div>
        <button className="btn btn-light" onClick={descargarPlantilla}>
          <span className="material-symbols-outlined">download</span>
          Descargar plantilla
        </button>
      </div>

      {!preview && (
        <div
          className={`import-dropzone${drag ? ' drag' : ''}`}
          onDragOver={e => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <span className="material-symbols-outlined">upload_file</span>
          <p>Arrastra tu archivo aquí o haz clic para seleccionarlo</p>
          <small>Formatos: .xlsx, .xls, .csv</small>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }}
            onChange={e => e.target.files[0] && leerArchivo(e.target.files[0])} />
        </div>
      )}

      {preview && !result && (
        <>
          <div style={{ background:'#FFFDF8', borderRadius: 16, border: '1px solid #DCD2BC', padding: '16px 20px' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#151515', marginBottom: 14 }}>
              Archivo: <span style={{ color: '#151515' }}>{preview.filename}</span> — {preview.rows.length} filas detectadas
              {preview.headerRow ? ` · encabezado en fila ${preview.headerRow}` : ''}
            </p>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#6E6759', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '.06em' }}>
              Mapeo de columnas (ajusta si es necesario)
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '10px' }}>
              {Object.keys(COLUMNAS_MAPA).map(campo => (
                <div className="form-group" key={campo}>
                  <label>{CAMPO_LABELS[campo] || campo}</label>
                  <select
                    value={mapping[campo] || ''}
                    onChange={e => setMapping(m => ({ ...m, [campo]: e.target.value || undefined }))}
                  >
                    <option value="">— sin asignar —</option>
                    {preview.headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Preview primeras 5 filas */}
          <div className="import-preview">
            <div className="import-preview-header">
              <span className="import-preview-title">Vista previa (primeras 5 filas)</span>
              <button className="btn btn-light btn-sm" onClick={() => setPreview(null)}>Cambiar archivo</button>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    {Object.keys(COLUMNAS_MAPA).filter(c => mapping[c]).map(c => (
                      <th key={c}>{CAMPO_LABELS[c] || c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.slice(0, 5).map((row, i) => (
                    <tr key={i} className={mapping.nombre && row[mapping.nombre] ? 'import-row-ok' : 'import-row-err'}>
                      {Object.keys(COLUMNAS_MAPA).filter(c => mapping[c]).map(c => (
                        <td key={c} style={{ fontSize: 12 }}>{textoCelda(row[mapping[c]]) || '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#4A463D' }}>
              <input type="checkbox" checked={actualizar} onChange={e => setActualizar(e.target.checked)} />
              Actualizar productos existentes (mismo código o nombre)
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-light" onClick={() => setPreview(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleImport} disabled={importing}>
                {importing ? 'Importando...' : `Importar ${preview.rows.length} productos`}
              </button>
            </div>
          </div>
        </>
      )}

      {result && (() => {
        const guardados = (result.creados || 0) + (result.actualizados || 0)
        const soloErrores = guardados === 0 && result.errores > 0
        const conErrores = result.errores > 0 && !soloErrores
        const icono = soloErrores ? 'error' : conErrores ? 'warning' : 'check_circle'
        const color = soloErrores ? '#dc2626' : conErrores ? '#d97706' : '#22c55e'
        const titulo = soloErrores
          ? 'No se pudo importar ningún producto'
          : conErrores
            ? 'Importación completada con errores'
            : 'Importación completada'
        return (
        <div style={{ background:'#FFFDF8', borderRadius: 18, border: '1px solid #DCD2BC', padding: '28px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 52, color }}>{icono}</span>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#151515' }}>{titulo}</h3>
          <div style={{ display: 'flex', gap: 20, fontSize: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
            {result.creados > 0 && (
              <div style={{ background: '#EAF6E4', color: '#166534', padding: '10px 20px', borderRadius: 12, fontWeight: 700 }}>
                ✓ {result.creados} creados
              </div>
            )}
            {result.actualizados > 0 && (
              <div style={{ background: '#DDF5F2', color: '#00837B', padding: '10px 20px', borderRadius: 12, fontWeight: 700 }}>
                ↻ {result.actualizados} actualizados
              </div>
            )}
            {result.errores > 0 && (
              <div style={{ background: '#FDECEA', color: '#9f1239', padding: '10px 20px', borderRadius: 12, fontWeight: 700 }}>
                ✗ {result.errores} errores
              </div>
            )}
          </div>
          {result.detalle?.length > 0 && (
            <div style={{ width: '100%', maxWidth: 640, textAlign: 'left', background: '#FDECEA', border: '1px solid #fecdd3', borderRadius: 12, padding: '12px 16px' }}>
              <p style={{ fontSize: 12, fontWeight: 800, color: '#9f1239', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                Filas con problemas
              </p>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#7f1d1d', display: 'flex', flexDirection: 'column', gap: 3 }}>
                {result.detalle.slice(0, 12).map((e, i) => <li key={i}>{e}</li>)}
              </ul>
              {result.detalle.length > 12 && (
                <p style={{ fontSize: 11, color: '#9f1239', marginTop: 6 }}>… y {result.detalle.length - 12} más</p>
              )}
            </div>
          )}
          <button className="btn btn-primary" onClick={() => { setPreview(null); setResult(null) }}>
            Importar otro archivo
          </button>
        </div>
        )
      })()}
    </div>
  )
}
