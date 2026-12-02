import { Box } from './Box.jsx'

const CAJAS = [
  { pos: [-6.9, 0.4, 2.3], size: [0.9, 0.8, 0.8], color: '#FFFDF8', rot: [0, 0.25, 0] },
  { pos: [-6.9, 0.98, 2.4], size: [0.45, 0.36, 0.5], color: '#F6F0E1', rot: [0, 0.25, 0] },
  { pos: [-7.6, 0.28, 1.4], size: [0.7, 0.56, 0.6], color: '#E3D8C1', rot: [0, 0.35, 0] },
  { pos: [-5.7, 0.3, 0.8], size: [0.55, 0.6, 0.65], color: '#DCD2BC', rot: [0, -0.2, 0] },
]

export default function CajasBodega({ active }) {
  return CAJAS.map((c, i) => (
    <Box
      key={i}
      position={c.pos}
      rotation={c.rot}
      size={c.size}
      color={active ? '#DDF5F2' : c.color}
      emissive={active ? '#00C2B5' : '#000000'}
      emissiveIntensity={active ? 0.45 : 0}
      roughness={active ? 0.4 : 0.8}
    />
  ))
}
