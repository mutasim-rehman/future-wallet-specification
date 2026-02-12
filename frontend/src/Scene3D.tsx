import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export function Scene3D() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000)
    camera.position.set(0, 0, 12)
    camera.lookAt(0, 0, 0)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(400, 320)
    renderer.setClearColor(0x000000, 0)
    container.appendChild(renderer.domElement)

    // Floating wireframe sphere (financial globe)
    const sphereGeo = new THREE.IcosahedronGeometry(2.5, 1)
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x0d9488,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    })
    const sphere = new THREE.Mesh(sphereGeo, sphereMat)
    scene.add(sphere)

    // Rising line/curve (trajectory)
    const curvePts: THREE.Vector3[] = []
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      curvePts.push(new THREE.Vector3(-3 + t * 6, -2 + t * t * 4, 0))
    }
    const curve = new THREE.CatmullRomCurve3(curvePts)
    const lineGeo = new THREE.TubeGeometry(curve, 32, 0.08, 8, false)
    const lineMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      transparent: true,
      opacity: 0.6,
    })
    const lineMesh = new THREE.Mesh(lineGeo, lineMat)
    scene.add(lineMesh)

    // Small floating rings
    const ringGeo = new THREE.TorusGeometry(0.6, 0.03, 8, 24)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0d9488,
      transparent: true,
      opacity: 0.5,
    })
    const rings: THREE.Mesh[] = []
    ;[[-1.5, 1.5, -1], [2, -1, 0.5], [-2, -1.5, -0.5]].forEach(([x, y, z]) => {
      const ring = new THREE.Mesh(ringGeo, ringMat.clone())
      ring.position.set(x, y, z)
      scene.add(ring)
      rings.push(ring)
    })

    let animationId: number
    const animate = () => {
      animationId = requestAnimationFrame(animate)
      const t = performance.now() * 0.0008
      sphere.rotation.y = t * 0.5
      sphere.rotation.x = Math.sin(t * 0.3) * 0.15
      lineMesh.rotation.z = Math.sin(t * 0.4) * 0.05
      rings.forEach((r, i) => {
        r.rotation.x = t * (0.2 + i * 0.1)
        r.rotation.y = t * (0.3 - i * 0.05)
        r.position.y += Math.sin(t + i) * 0.002
      })
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      const w = Math.min(400, container.clientWidth)
      const h = Math.min(320, container.clientHeight)
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    handleResize()
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animationId)
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [])

  return <div ref={containerRef} className="scene3d-container" aria-hidden="true" />
}
