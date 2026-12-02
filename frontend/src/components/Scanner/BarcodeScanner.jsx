import { useEffect, useRef, useState } from 'react'
import Modal from '../Common/Modal'

export default function BarcodeScanner({ open, onClose, onScan, inline = false }) {
  const videoRef   = useRef(null)
  const streamRef  = useRef(null)
  const intervalRef = useRef(null)
  const activeRef  = useRef(false)
  const [error,  setError]  = useState(null)
  const [result, setResult] = useState(null)
  const [manual, setManual] = useState('')

  const stopCamera = () => {
    activeRef.current = false
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null }
    if (streamRef.current)   { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null }
  }

  const startCamera = async () => {
    setError(null); setResult(null)
    if (!activeRef.current) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      if (!activeRef.current) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play() }

      if (typeof window.BarcodeDetector !== 'undefined') {
        const detector = new window.BarcodeDetector({ formats: ['ean_13','ean_8','code_128','code_39','upc_a','upc_e','qr_code'] })
        intervalRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return
          try {
            const codes = await detector.detect(videoRef.current)
            if (codes.length > 0) {
              const code = codes[0].rawValue
              setResult(code)
              onScan?.(code)
              stopCamera()
              if (inline) {
                // Sigue escaneando (múltiples productos) con una pausa breve
                setTimeout(() => { if (activeRef.current) startCamera() }, 1400)
              }
            }
          } catch {}
        }, 300)
      } else {
        setError('BarcodeDetector API no disponible en este navegador. Usa Chrome 83+ o Edge. Puedes ingresar el código manualmente.')
      }
    } catch (e) {
      if (activeRef.current) setError('No se pudo acceder a la cámara. Verifica que hayas dado permiso.')
    }
  }

  useEffect(() => {
    if (open) { activeRef.current = true; setResult(null); setManual(''); startCamera() }
    else { activeRef.current = false; stopCamera() }
    return stopCamera
  }, [open])

  const submitManual = (e) => {
    e.preventDefault()
    if (!manual.trim()) return
    setResult(manual.trim())
    onScan?.(manual.trim())
  }

  const content = (
    <>
      <div className="scanner-viewport">
        <video ref={videoRef} playsInline muted className="scanner-video" />
        <div className="scanner-overlay">
          <div className="scanner-frame">
            <span className="scanner-corner tl" /><span className="scanner-corner tr" />
            <span className="scanner-corner bl" /><span className="scanner-corner br" />
          </div>
          <div className="scanner-laser" />
        </div>
        {result && (
          <div className="scanner-result-overlay">
            <span className="material-symbols-outlined" style={{ color: '#22c55e', fontSize: 40 }}>check_circle</span>
            <p className="scanner-found-code">{result}</p>
          </div>
        )}
      </div>

      {error && (
        <div className="scanner-error">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>warning</span>
          {error}
        </div>
      )}

      <div className="scanner-inline-mid" style={{ textAlign: 'center', color: '#8C8474', fontWeight: 600 }}>— o ingresa manualmente —</div>

      <form onSubmit={submitManual} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <input
          type="text"
          placeholder="Código de barras o EAN..."
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          style={{ flex: 1, fontFamily: 'monospace', letterSpacing: '.08em' }}
        />
        <button type="submit" className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>Buscar</button>
      </form>
    </>
  )

  if (inline) {
    if (!open) return null
    return (
      <div className="scanner-inline">
        <div className="scanner-inline-head">
          <span className="material-symbols-outlined">qr_code_scanner</span>
          Escáner de códigos
          {onClose && (
            <button type="button" className="scanner-inline-close" onClick={onClose} aria-label="Cerrar escáner">
              <span className="material-symbols-outlined">close</span>
            </button>
          )}
        </div>
        {content}
      </div>
    )
  }

  return (
    <Modal open={open} onClose={() => { stopCamera(); onClose() }}>
      <h2 className="modal-h2">
        <span className="material-symbols-outlined">qr_code_scanner</span>
        Escanear código
      </h2>
      {content}
      <div className="modal-actions" style={{ marginTop: 16 }}>
        <button className="btn btn-light" onClick={() => { stopCamera(); onClose() }}>Cerrar</button>
        {!result && !error && (
          <button className="btn btn-primary" onClick={startCamera}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>videocam</span>
            Reintentar cámara
          </button>
        )}
      </div>
    </Modal>
  )
}
