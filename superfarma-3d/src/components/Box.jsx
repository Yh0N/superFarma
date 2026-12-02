export function Box({ size = [1, 1, 1], color = '#FFFDF8', roughness = 0.65, metalness = 0, transparent, opacity, emissive, emissiveIntensity, ...props }) {
  return (
    <mesh castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        transparent={transparent}
        opacity={opacity}
        emissive={emissive || '#000000'}
        emissiveIntensity={emissiveIntensity || 0}
      />
    </mesh>
  )
}
