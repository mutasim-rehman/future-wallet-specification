import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export function CubeLoadingScene() {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    camera.position.set(0, 0, 12)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)

    const setSize = () => {
      const width = Math.min(420, container.clientWidth || 420)
      const height = Math.min(260, container.clientHeight || 260)
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    setSize()
    container.appendChild(renderer.domElement)

    const ambient = new THREE.AmbientLight(0xffffff, 0.7)
    scene.add(ambient)

    const directional = new THREE.DirectionalLight(0xffffff, 0.7)
    directional.position.set(5, 8, 10)
    scene.add(directional)

    const palette = [0x0d9488, 0x0891b2, 0xd97706]
    const cubes: THREE.Mesh[] = []

    const gridSize = 3
    const spacing = 2.2

    for (let x = -gridSize; x <= gridSize; x++) {
      for (let y = -gridSize; y <= gridSize; y++) {
        const geometry = new THREE.BoxGeometry(1, 1, 1)
        const color = palette[(Math.abs(x) + Math.abs(y)) % palette.length]
        const material = new THREE.MeshStandardMaterial({
          color,
          metalness: 0.5,
          roughness: 0.25,
        })
        const cube = new THREE.Mesh(geometry, material)
        cube.position.set(x * spacing * 0.4, y * spacing * 0.4, (Math.random() - 0.5) * 3)
        cube.scale.setScalar(0.7 + Math.random() * 0.5)
        cubes.push(cube)
        scene.add(cube)
      }
    }

    const grid = new THREE.GridHelper(16, 8, 0x94a3b8, 0xe5e7eb)
    grid.position.y = -4.5
    grid.position.z = -2
    scene.add(grid)

    let animationId: number
    const animate = () => {
      animationId = requestAnimationFrame(animate)
      const t = performance.now() * 0.001

      cubes.forEach((cube, i) => {
        const speed = 0.6 + (i % 5) * 0.1
        cube.rotation.x += 0.01 * speed
        cube.rotation.y += 0.012 * speed
        cube.position.y += Math.sin(t * speed + i) * 0.003
      })

      scene.rotation.y = Math.sin(t * 0.2) * 0.25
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

  return <div ref={containerRef} className="cube-loading-container" aria-hidden="true" />
}

