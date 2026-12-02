export const CATEGORIAS = [
  'Medicamentos',
  'Vitaminas y suplementos',
  'Cuidado personal',
  'Dispositivos médicos',
  'Productos naturales',
  'Cosméticos',
  'Bebés y maternidad',
  'Otros',
]

export const INVIMA_ESTADOS = [
  { value: 'vigente', label: 'Vigente' },
  { value: 'tramite', label: 'Trámite' },
  { value: 'vencido', label: 'Vencido' },
]

export const PRESENTACIONES = [
  'Tabletas',
  'Cápsulas',
  'Grageas',
  'Jarabe',
  'Suspensión',
  'Gotas',
  'Forma líquida',
  'Sobres',
  'Supositorios',
  'Óvulos',
  'Ampollas',
  'Cremas tubo',
  'Ungüentos',
  'Gel',
  'Inhaladores',
  'Parches transdérmicos',
  'Otro',
]

export const invimaLabel = (v) =>
  (INVIMA_ESTADOS.find((e) => e.value === v) || {}).label || v || 'Vigente'

export const STATUS_LABELS = {
  ok:      'Disponible',
  low:     'Stock bajo',
  out:     'Sin stock',
  expired: 'Por vencer',
}
