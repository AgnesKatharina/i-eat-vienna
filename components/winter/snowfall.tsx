"use client"

import { useEffect, useRef } from "react"

type Flake = {
  x: number
  y: number
  prevY: number
  size: number
  speed: number
  drift: number
  phase: number
  rotation: number
  spin: number
  opacity: number
}

type Cap = {
  heights: number[]
  maxHeights: number[]
  drips: number[]
  overhang: number
  scale: number
}

type Point = { x: number; y: number }

const BUCKET_WIDTH = 8
const CAP_OVERHANG = 4
const TARGET_REFRESH_FRAMES = 90

function drawSnowflake(ctx: CanvasRenderingContext2D, flake: Flake) {
  const r = flake.size
  ctx.save()
  ctx.translate(flake.x, flake.y)
  ctx.rotate(flake.rotation)
  ctx.strokeStyle = `rgba(140, 182, 224, ${flake.opacity})`
  ctx.lineWidth = Math.max(1, r / 6)
  ctx.lineCap = "round"
  ctx.beginPath()
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3)
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -r)
    if (r >= 4) {
      for (const at of [0.45, 0.72]) {
        const branch = r * (at === 0.45 ? 0.32 : 0.24)
        ctx.moveTo(0, -r * at)
        ctx.lineTo(-branch, -r * at - branch)
        ctx.moveTo(0, -r * at)
        ctx.lineTo(branch, -r * at - branch)
      }
    }
  }
  ctx.stroke()
  ctx.restore()
}

function traceSmooth(ctx: CanvasRenderingContext2D, points: Point[]) {
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2
    const midY = (points[i].y + points[i + 1].y) / 2
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY)
  }
  const last = points[points.length - 1]
  ctx.lineTo(last.x, last.y)
}

function createCap(width: number, scale: number): Cap {
  const count = Math.max(8, Math.round(width / BUCKET_WIDTH))
  const seed = Math.random() * 10
  const edgeFactor = (i: number) => Math.min(1, Math.sin((Math.PI * i) / (count - 1)) * 1.8)
  return {
    heights: Array.from({ length: count }, (_, i) => 1.5 * scale * edgeFactor(i)),
    maxHeights: Array.from(
      { length: count },
      (_, i) =>
        Math.max(2, 12 + 5 * Math.sin(i * 0.42 + seed) + 3 * Math.sin(i * 0.17 + seed * 2)) * scale * edgeFactor(i),
    ),
    drips: Array.from(
      { length: count },
      (_, i) => (2 + 5 * Math.max(0, Math.sin(i * 0.8 + seed))) * scale * edgeFactor(i),
    ),
    overhang: Math.max(1, CAP_OVERHANG * scale),
    scale,
  }
}

function drawCap(ctx: CanvasRenderingContext2D, rect: DOMRect, cap: Cap) {
  const count = cap.heights.length
  const left = rect.left - cap.overhang
  const width = rect.width + cap.overhang * 2
  const xAt = (i: number) => left + (i / (count - 1)) * width

  const top = cap.heights.map((h, i) => ({ x: xAt(i), y: rect.top - h }))
  const bottom = cap.heights
    .map((h, i) => ({ x: xAt(i), y: rect.top + 1 + cap.drips[i] * Math.min(1, h / 8) }))
    .reverse()

  const tracePath = () => {
    ctx.beginPath()
    ctx.moveTo(top[0].x, top[0].y)
    traceSmooth(ctx, top)
    ctx.lineTo(bottom[0].x, bottom[0].y)
    traceSmooth(ctx, bottom)
    ctx.closePath()
  }

  ctx.save()
  ctx.translate(0, 3)
  tracePath()
  ctx.fillStyle = "rgba(196, 220, 242, 0.95)"
  ctx.fill()
  ctx.restore()

  tracePath()
  ctx.fillStyle = "#ffffff"
  ctx.fill()
  ctx.strokeStyle = "rgba(165, 198, 228, 0.8)"
  ctx.lineWidth = 1
  ctx.stroke()
}

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let frame = 0
    let frameCount = 0
    let targets: HTMLElement[] = []
    const caps = new Map<HTMLElement, Cap>()

    const createFlake = (startAtTop: boolean): Flake => {
      const y = startAtTop ? -12 : Math.random() * height
      return {
        x: Math.random() * width,
        y,
        prevY: y,
        size: Math.random() * 5 + 3,
        speed: Math.random() * 0.6 + 0.5,
        drift: Math.random() * 0.5 + 0.2,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.02,
        opacity: Math.random() * 0.35 + 0.6,
      }
    }

    const refreshTargets = () => {
      targets = Array.from(document.querySelectorAll<HTMLElement>("[data-snow-cap]"))
    }

    const getCap = (el: HTMLElement, rect: DOMRect) => {
      const expected = Math.max(8, Math.round(rect.width / BUCKET_WIDTH))
      let cap = caps.get(el)
      if (!cap || cap.heights.length !== expected) {
        cap = createCap(rect.width, Number(el.dataset.snowScale) || 1)
        caps.set(el, cap)
      }
      return cap
    }

    const deposit = (cap: Cap, rect: DOMRect, x: number) => {
      const count = cap.heights.length
      const center = Math.round(((x - rect.left + cap.overhang) / (rect.width + cap.overhang * 2)) * (count - 1))
      for (let k = -4; k <= 4; k++) {
        const i = center + k
        if (i < 0 || i >= count) continue
        cap.heights[i] = Math.min(cap.maxHeights[i], cap.heights[i] + 1.2 * cap.scale * Math.exp(-(k * k) / 6))
      }
    }

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(110, Math.round((width * height) / 14000))
      flakes = Array.from({ length: count }, () => createFlake(false))
      refreshTargets()
    }

    const draw = () => {
      frameCount++
      if (frameCount % TARGET_REFRESH_FRAMES === 0) refreshTargets()

      ctx.clearRect(0, 0, width, height)

      const visible = targets
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .filter(({ rect }) => rect.width > 0 && rect.bottom > -30 && rect.top < height + 30)
        .map(({ el, rect }) => ({ rect, cap: getCap(el, rect) }))

      for (const flake of flakes) {
        flake.prevY = flake.y
        flake.phase += 0.01
        flake.y += flake.speed
        flake.x += Math.sin(flake.phase) * flake.drift
        flake.rotation += flake.spin

        let landed = false
        for (const { rect, cap } of visible) {
          if (flake.x < rect.left || flake.x > rect.right) continue
          const count = cap.heights.length
          const i = Math.round(((flake.x - rect.left + cap.overhang) / (rect.width + cap.overhang * 2)) * (count - 1))
          const surface = rect.top - (cap.heights[i] ?? 0)
          if (flake.prevY < surface && flake.y >= surface) {
            deposit(cap, rect, flake.x)
            landed = true
            break
          }
        }

        if (landed || flake.y > height + 12) {
          Object.assign(flake, createFlake(true))
          continue
        }
        if (flake.x > width + 12) flake.x = -12
        if (flake.x < -12) flake.x = width + 12

        drawSnowflake(ctx, flake)
      }

      for (const { rect, cap } of visible) drawCap(ctx, rect, cap)

      frame = requestAnimationFrame(draw)
    }

    resize()
    draw()
    window.addEventListener("resize", resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40" />
}
