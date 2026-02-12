import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export function IntroScene3D() {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = null

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    camera.position.set(0, 2, 14)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)

    const setSize = () => {
      const width = Math.min(520, container.clientWidth || 520)
      const height = Math.min(260, container.clientHeight || 260)
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    setSize()
    container.appendChild(renderer.domElement)

    const ambient = new THREE.AmbientLight(0xffffff, 0.6)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.9)
    keyLight.position.set(6, 10, 10)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.4)
    rimLight.position.set(-6, -4, -8)
    scene.add(rimLight)

    const ringGeometry = new THREE.TorusGeometry(3.5, 0.15, 24, 96)
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      metalness: 0.8,
      roughness: 0.2,
      emissive: 0x0f766e,
      emissiveIntensity: 0.3,
    })
    const ring = new THREE.Mesh(ringGeometry, ringMaterial)
    ring.rotation.x = Math.PI / 2.2
    scene.add(ring)

    const nodes: THREE.Mesh[] = []
    const nodeGeometry = new THREE.SphereGeometry(0.12, 16, 16)
    const nodeMaterial = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf97316,
      emissiveIntensity: 0.6,
      metalness: 0.5,
      roughness: 0.3,
    })

    const nodeCount = 18
    for (let i = 0; i < nodeCount; i++) {
      const node = new THREE.Mesh(nodeGeometry, nodeMaterial.clone())
      scene.add(node)
      nodes.push(node)
    }

    const bars: THREE.Mesh[] = []
    const barGeometry = new THREE.BoxGeometry(0.2, 1, 0.2)
    const barMaterial = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.2,
      roughness: 0.4,
    })

    const barCols = 18
    for (let i = 0; i < barCols; i++) {
      const bar = new THREE.Mesh(barGeometry, barMaterial.clone())
      const x = (i - barCols / 2) * 0.6
      bar.position.set(x, -3.5, -1)
      bar.scale.y = 0.3 + Math.random() * 1.2
      bars.push(bar)
      scene.add(bar)
    }

    const grid = new THREE.GridHelper(30, 30, 0xe5e7eb, 0xe5e7eb)
    grid.position.y = -4
    grid.position.z = -4
    scene.add(grid)

    let animationId: number
    const animate = () => {
      animationId = requestAnimationFrame(animate)
      const t = performance.now() * 0.001

      ring.rotation.y = t * 0.25

      nodes.forEach((node, i) => {
        const angle = (i / nodeCount) * Math.PI * 2 + t * 0.6
        const radius = 3.5 + Math.sin(t * 0.4 + i) * 0.2
        const yOffset = Math.sin(angle * 2 + t) * 0.3
        node.position.set(Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius * 0.4)
      })

      bars.forEach((bar, i) => {
        const base = 0.6 + (i % 5) * 0.2
        const pulse = Math.sin(t * 2 + i * 0.4) * 0.4
        const height = Math.max(0.2, base + pulse)
        bar.scale.y = height
        bar.position.y = -4 + height / 2
      })

      camera.position.x = Math.sin(t * 0.2) * 2.2
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)
    }

    animate()

    window.addEventListener('resize', setSize)

    return () => {
      window.removeEventListener('resize', setSize)
      cancelAnimationFrame(animationId)
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={containerRef} className="intro-scene-container" aria-hidden="true" />
}

