import * as THREE from 'three'
import { UNITS } from '../config/units.js'

const GQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0))
const AXIS_Y = new THREE.Vector3(0, 1, 0)

function toWorld(position, rotY, offset) {
  const v = new THREE.Vector3(offset[0], offset[1], offset[2])
  if (rotY) v.applyAxisAngle(AXIS_Y, rotY)
  v.add(new THREE.Vector3(position[0], position[1], position[2]))
  v.applyQuaternion(GQ)
  return v
}

function unitFront(rotY) {
  const v = new THREE.Vector3(0, 0, 1)
  if (rotY) v.applyAxisAngle(AXIS_Y, rotY)
  v.applyQuaternion(GQ)
  return v
}

export function getSlots() {
  const slots = []
  UNITS.forEach((u) => {
    const rotY = u.rotation?.[1] ?? 0
    const f = unitFront(rotY)
    const add = (label, offset, w, d, gap, opts = {}) => {
      slots.push({
        id: `${u.name}-${label}`,
        label,
        unit: u.name,
        unitId: u.name,
        w,
        d,
        gap,
        volY: opts.volY ?? gap / 2,
        board: opts.board ?? true,
        drawerIndex: opts.drawerIndex,
        rotY: Math.atan2(f.x, f.z),
        pos: toWorld(u.position, rotY, offset).toArray(),
        front: [f.x, f.y, f.z],
      })
    }

    if (u.kind === 'estante') {
      if (u.top) {
        add('Repisa 0', [0, 2.0, 0], 0.9, 0.32, 0.15)
      }
      if (u.type === 'abierto') {
        const n = u.repisas ?? 5
        for (let i = 0; i < n; i++) {
          const y = ((n - i) * 2.0) / (n + 1)
          add(`Repisa ${i + 1}`, [0, y, 0], 0.9, 0.32, 2.0 / (n + 1))
        }
      } else {
        ;[1.68, 1.3, 0.92].forEach((y, i) => add(`Repisa ${i + 1}`, [0, y, 0], 0.9, 0.32, 0.36))
        for (let i = 0; i < 4; i++) {
          add(`Cajón ${i + 1}`, [0, 0.11 + 0.22 * (3 - i), 0], 0.9, 0.32, 0.22, {
            volY: 0,
            board: false,
            drawerIndex: 3 - i,
          })
        }
      }
    } else {
      const n = u.repisas
      const yBase = 0.1
      const yTapa = u.height - 0.1
      const gap = (yTapa - yBase) / (n + 1)
      // N+1 niveles: el de la base cuenta como Nivel 1, más los N huecos de las repisas.
      // La posición es la base del hueco (apoyada sobre la base/repisa), no el centro.
      for (let i = 0; i <= n; i++) {
        const y = yBase + gap * i
        add(`Nivel ${i + 1}`, [0, y, 0], u.width - 0.1, 0.34, gap)
      }
    }
  })
  return slots
}

export function pickRandomSlot() {
  const slots = getSlots()
  return slots[Math.floor(Math.random() * slots.length)]
}
