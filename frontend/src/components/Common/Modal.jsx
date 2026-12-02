export default function Modal({ open, onClose, children, size }) {
  if (!open) return null
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal-box${size ? ` modal-box-${size}` : ''}`}>{children}</div>
    </div>
  )
}
