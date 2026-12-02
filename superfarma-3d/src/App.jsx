import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Edges, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import Store from './components/Store.jsx'
import { getSlots } from './lib/slots.js'

const DEFAULT_POS = [0, 6, 10.5]
const DEFAULT_TARGET = [0, 1.5, 0]
const OVERVIEW_POS = [0, 16, 2]
const OVERVIEW_TGT = [0, 0, -2]

const UNIT_ALIASES = {
  'Vitrina izquierda': 'Vitrina 1',
  'Vitrina centro': 'Vitrina 2',
  'Vitrina derecha': 'Vitrina 3',
  'Vitrina del pasillo': 'Vitrina 4',
  'Vitrina ancha 1': 'Vitrina 5',
  'Vitrina angosta': 'Vitrina 6',
  'Vitrina ancha 2': 'Vitrina 7',
}

function easeInOutCubic(p) {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
}

function CameraRig({ fly }) {
  const controls = useRef()
  const { camera } = useThree()
  const anim = useRef(null)

  useEffect(() => {
    if (fly) {
      anim.current = {
        t: 0,
        duration: fly.duration || 1.8,
        fromPos: camera.position.clone(),
        fromTgt: controls.current.target.clone(),
        toPos: new THREE.Vector3(...fly.pos),
        toTgt: new THREE.Vector3(...fly.tgt),
        onDone: fly.onDone,
      }
      controls.current.enabled = false
    }
  }, [fly])

  useFrame((_, delta) => {
    const a = anim.current
    if (!a) return
    a.t += delta
    const p = Math.min(1, a.t / a.duration)
    const e = easeInOutCubic(p)
    const arc = Math.sin(p * Math.PI) * 1.1
    camera.position.lerpVectors(a.fromPos, a.toPos, e)
    camera.position.y += arc
    controls.current.target.lerpVectors(a.fromTgt, a.toTgt, e)
    controls.current.update()
    if (p >= 1) {
      anim.current = null
      controls.current.enabled = true
      a.onDone?.()
    }
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={DEFAULT_TARGET}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.2}
      maxDistance={20}
      maxPolarAngle={Math.PI / 2 - 0.03}
    />
  )
}

function Resaltado({ slot }) {
  const mat = useRef()
  const fillMat = useRef()
  const light = useRef()
  const group = useRef()
  const intro = useRef(0)

  useFrame(({ clock }, delta) => {
    if (intro.current < 1) intro.current = Math.min(1, intro.current + delta / 1.5)
    const t = easeInOutCubic(intro.current)
    if (group.current) {
      const s = 0.2 + 0.8 * t
      group.current.scale.set(s, 1, s)
    }
    const k = Math.sin(clock.elapsedTime * 4)
    if (mat.current) mat.current.emissiveIntensity = (1.2 + k * 0.4) * t
    if (fillMat.current) fillMat.current.opacity = (0.05 + k * 0.02) * t
    if (light.current) light.current.intensity = (4 + k * 2) * t
  })

  const gapH = Math.max(slot.gap, 0.12)

  return (
    <group ref={group} position={slot.pos} rotation={[0, slot.rotY, 0]}>
      {/* Tabla roja brillante con la forma de la repisa */}
      {slot.board && (
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[slot.w, 0.03, slot.d]} />
          <meshStandardMaterial
            ref={mat}
            color="#00C2B5"
            emissive="#00C2B5"
            emissiveIntensity={1.2}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Contorno del hueco en forma de cajón */}
      <mesh position={[0, slot.volY, 0]}>
        <boxGeometry args={[slot.w + 0.05, gapH, slot.d + 0.05]} />
        <meshBasicMaterial ref={fillMat} color="#00C2B5" transparent opacity={0.05} depthWrite={false} />
        <Edges color="#00C2B5" />
      </mesh>

      {/* Luz roja que ilumina la zona */}
      <pointLight ref={light} color="#00C2B5" intensity={4} distance={3} decay={2} />
    </group>
  )
}

export default function App() {
  const [test, setTest] = useState(null)
  const [fly, setFly] = useState(null)
  const [info, setInfo] = useState('')
  const [drawerReq, setDrawerReq] = useState(null)
  const [bodega, setBodega] = useState(false)
  const [unitAll, setUnitAll] = useState(null)

  const groups = useMemo(() => {
    const m = {}
    getSlots().forEach((s) => {
      if (!m[s.unitId]) m[s.unitId] = { name: s.unit, slots: [] }
      m[s.unitId].slots.push(s)
    })
    return m
  }, [])

  const goToSlot = (slot) => {
    const [px, py, pz] = slot.pos
    const [fx, , fz] = slot.front
    const camPos = [px + fx * 2.1, py + 1.5, pz + fz * 2.1]
    const key = Date.now()
    setTest(null)
    setBodega(false)
    setUnitAll(null)
    setInfo(`${slot.unit} · ${slot.label}`)
    setFly({
      pos: DEFAULT_POS,
      tgt: DEFAULT_TARGET,
      duration: 1.1,
      key: `d${key}`,
      onDone: () => {
        setDrawerReq(
          slot.drawerIndex !== undefined
            ? { id: slot.unitId, index: slot.drawerIndex, key }
            : null
        )
        setTest(slot)
        setFly({
          pos: camPos,
          tgt: slot.pos,
          duration: 1.9,
          key: `s${key}`,
        })
      },
    })
  }

  // Vista desde arriba: todo el local (los 2 cubos) con el mueble completo encendido
  const goToUnitAll = (unitId) => {
    const key = Date.now()
    setTest(null)
    setBodega(false)
    setDrawerReq(null)
    setUnitAll(unitId)
    setInfo(`Todo · ${groups[unitId].name}`)
    setFly({
      pos: DEFAULT_POS,
      tgt: DEFAULT_TARGET,
      duration: 1.1,
      key: `u${key}`,
      onDone: () => {
        setFly({
          pos: OVERVIEW_POS,
          tgt: OVERVIEW_TGT,
          duration: 2.0,
          key: `u2${key}`,
        })
      },
    })
  }

  const BODEGA_POS = [-1.7, 0.4, -6.8]
  const BODEGA_CAM = [-1.7, 2.6, -4.6]

  const handleBodega = () => {
    const key = Date.now()
    setTest(null)
    setDrawerReq(null)
    setBodega(false)
    setUnitAll(null)
    setInfo('Bodega · medicamento guardado')
    setFly({
      pos: DEFAULT_POS,
      tgt: DEFAULT_TARGET,
      duration: 1.1,
      key: `b${key}`,
      onDone: () => {
        setBodega(true)
        setFly({
          pos: BODEGA_CAM,
          tgt: BODEGA_POS,
          duration: 1.9,
          key: `b2${key}`,
        })
      },
    })
  }

  // Llegada desde SuperFarma vía URL: ?unit=Estante 1&slot=Repisa 2  ó  ?bodega=1
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const rawUnit = q.get('unit')
    const unit = UNIT_ALIASES[rawUnit] || rawUnit
    const slot = q.get('slot')
    const bodega = q.get('bodega')
    if (!unit && bodega !== '1') return
    const timer = setTimeout(() => {
      if (bodega === '1') { handleBodega(); return }
      const g = groups[unit]
      if (!g) return
      if (slot) {
        const s = g.slots.find((x) => x.label === slot)
        if (s) { goToSlot(s); return }
      }
      goToUnitAll(unit)
    }, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="app-root">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: DEFAULT_POS, fov: 45, near: 0.1, far: 100 }}
      >
        <color attach="background" args={['#F5EFE2']} />
        <fog attach="fog" args={['#F5EFE2', 22, 40]} />

        <ambientLight intensity={0.62} />
        <hemisphereLight args={['#FFFDF8', '#DCD2BC', 0.55]} />
        <directionalLight
          position={[7, 11, 6]}
          intensity={1.35}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
          shadow-camera-far={30}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-7, 5, -6]} intensity={0.35} color="#F3EADA" />
        <directionalLight position={[0, 2, -9]} intensity={0.25} color="#ffffff" />

        <Store openDrawer={drawerReq} bodega={bodega} highlightUnit={unitAll} />
        <CameraRig fly={fly} />
        {test && <Resaltado slot={test} />}
      </Canvas>

      <div className="ui-location" aria-live="polite">
        {info || 'SuperFarma 3D'}
      </div>
    </div>
  )
}
