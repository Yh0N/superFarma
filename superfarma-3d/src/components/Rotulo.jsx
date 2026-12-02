import { useMemo } from 'react'
import * as THREE from 'three'
import { LAYOUT } from '../config/layout.js'

function makeTextTexture(text) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#F8F3E7'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = '#00837B'
  ctx.font = 'bold 110px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, c.width / 2, c.height / 2)
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 8
  return tex
}

export default function Rotulo({ x = 0, z = -2.92, rotation = [0, 0, 0] }) {
  const texture = useMemo(() => makeTextTexture('SuperFarma'), [])
  const r = LAYOUT.rotulo
  return (
    <group position={[x, r.y, z]} rotation={rotation}>
      {/* Marco */}
      <mesh position={[0, 0, -0.03]}>
        <boxGeometry args={[r.width + 0.1, r.height + 0.1, 0.06]} />
        <meshStandardMaterial color="#FFFDF8" roughness={0.5} />
      </mesh>
      {/* Texto */}
      <mesh position={[0, 0, 0.015]}>
        <planeGeometry args={[r.width, r.height]} />
        <meshStandardMaterial map={texture} roughness={0.8} />
      </mesh>
    </group>
  )
}
