import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useTheme } from '../theme.js'

const TEXT = { cmd: '#F1F1F6', out: '#C9C2FF', hi: '#A99BFF', ok: '#5EEAD4' }
const PROMPT = '#5EEAD4'
const CURSOR = '#8B7CFF'

const countChars = (lines) => lines.reduce((sum, [prompt, text]) => sum + prompt.length + text.length, 0)
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

export default function TerminalScene({ lines, label }) {
  const boxRef = useRef(null)
  const canvasRef = useRef(null)
  const linesRef = useRef(lines)
  const dustRef = useRef(null)
  const renderRef = useRef(null)
  const theme = useTheme()

  linesRef.current = lines

  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    } catch {
      return undefined // No WebGL: the page still works, just without the 3D terminal.
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
    camera.position.set(0, 0.05, 5.4)
    scene.add(new THREE.AmbientLight(0xffffff, 1.4))
    const sun = new THREE.DirectionalLight(0xffffff, 1.6)
    sun.position.set(3, 4, 5)
    scene.add(sun)

    // The terminal screen is a 2D canvas drawn onto the front of a 3D box.
    const screen = document.createElement('canvas')
    screen.width = 1024
    screen.height = 680
    const ctx = screen.getContext('2d')
    const texture = new THREE.CanvasTexture(screen)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.minFilter = THREE.LinearFilter

    function draw(typed, showCursor) {
      ctx.fillStyle = '#0C0D11'
      ctx.fillRect(0, 0, 1024, 680)
      ctx.fillStyle = '#17181F'
      ctx.fillRect(0, 0, 1024, 64)
      ;[['#FF6B7A', 40], ['#F5C451', 80], ['#5EEAD4', 120]].forEach(([color, x]) => {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(x, 32, 12, 0, Math.PI * 2)
        ctx.fill()
      })
      const handle = linesRef.current[1]?.[1] || 'user'
      ctx.fillStyle = '#6E6F80'
      ctx.font = "26px 'JetBrains Mono', monospace"
      ctx.fillText(`${handle}@portfolio: ~`, 170, 41)

      ctx.font = "38px 'JetBrains Mono', monospace"
      let y = 130
      let left = typed
      let cursorX = 48
      let cursorY = 130
      for (const [prompt, text, kind] of linesRef.current) {
        if (left <= 0) break
        let x = 48
        const p = prompt.slice(0, Math.min(prompt.length, left))
        left -= p.length
        ctx.fillStyle = PROMPT
        ctx.fillText(p, x, y)
        x += ctx.measureText(p).width
        const t = text.slice(0, Math.max(0, Math.min(text.length, left)))
        left -= t.length
        ctx.fillStyle = TEXT[kind]
        ctx.fillText(t, x, y)
        x += ctx.measureText(t).width
        cursorX = x
        cursorY = y
        y += 64
      }
      if (typed >= countChars(linesRef.current)) {
        ctx.fillStyle = PROMPT
        ctx.fillText('$ ', 48, y)
        cursorX = 48 + ctx.measureText('$ ').width
        cursorY = y
      }
      if (showCursor) {
        ctx.fillStyle = CURSOR
        ctx.fillRect(cursorX + 6, cursorY - 32, 20, 40)
      }
      texture.needsUpdate = true
    }

    const group = new THREE.Group()
    group.rotation.set(0.05, -0.28, 0)
    scene.add(group)

    const bodyGeo = new THREE.BoxGeometry(2.7, 1.8, 0.14)
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1d1e27 })
    const body = new THREE.Mesh(bodyGeo, bodyMat)
    group.add(body)
    const edgeGeo = new THREE.EdgesGeometry(bodyGeo)
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x7a68f5 })
    body.add(new THREE.LineSegments(edgeGeo, edgeMat))

    const frontGeo = new THREE.PlaneGeometry(2.56, 1.7)
    const frontMat = new THREE.MeshBasicMaterial({ map: texture })
    const front = new THREE.Mesh(frontGeo, frontMat)
    front.position.z = 0.071
    group.add(front)

    const points = []
    for (let i = 0; i < 140; i++) {
      const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1)
        .normalize()
        .multiplyScalar(2.2 + Math.random())
      points.push(v.x, v.y, v.z)
    }
    const dustGeo = new THREE.BufferGeometry()
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    const dustMat = new THREE.PointsMaterial({ color: cssVar('--dust') || '#8B7CFF', size: 0.035 })
    scene.add(new THREE.Points(dustGeo, dustMat))
    dustRef.current = dustMat

    const render = () => renderer.render(scene, camera)
    renderRef.current = render

    const resize = () => {
      const w = box.clientWidth || 400
      const h = box.clientHeight || 380
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      render()
    }
    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(box)

    let visible = true
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    visibilityObserver.observe(box)

    let frameId = 0
    if (reduce) {
      const still = () => {
        draw(countChars(linesRef.current), true)
        render()
      }
      still()
      document.fonts?.ready.then(still)
    } else {
      let frame = 0
      let typed = 0
      let hold = 0
      let last = ''
      const loop = () => {
        frameId = requestAnimationFrame(loop)
        if (!visible) return
        frame++
        const total = countChars(linesRef.current)
        if (typed < total) {
          if (frame % 3 === 0) typed++
        } else if (++hold > 200) {
          typed = 0
          hold = 0
        }
        const cursor = Math.floor(frame / 28) % 2 === 0
        const key = `${typed}:${cursor}`
        if (key !== last) {
          draw(typed, cursor)
          last = key
        }
        render()
      }
      frameId = requestAnimationFrame(loop)
    }

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      ;[bodyGeo, bodyMat, edgeGeo, edgeMat, frontGeo, frontMat, dustGeo, dustMat, texture].forEach((d) => d.dispose())
      renderer.dispose()
      dustRef.current = null
      renderRef.current = null
    }
  }, [])

  // Match the particle colour to the light or dark theme.
  useEffect(() => {
    if (!dustRef.current) return
    dustRef.current.color.set(cssVar('--dust') || '#8B7CFF')
    renderRef.current?.()
  }, [theme])

  return (
    <div ref={boxRef} className="scene">
      <canvas ref={canvasRef} role="img" aria-label={label} />
    </div>
  )
}
