"use client"

import { useEffect, useRef } from "react"

type Flake = {
  x: number
  y: number
  radius: number
  speed: number
  drift: number
  phase: number
  opacity: number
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

    const createFlake = (startAtTop: boolean): Flake => ({
      x: Math.random() * width,
      y: startAtTop ? -10 : Math.random() * height,
      radius: Math.random() * 2.5 + 1,
      speed: Math.random() * 0.6 + 0.4,
      drift: Math.random() * 0.6 + 0.2,
      phase: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.5 + 0.5,
    })

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(140, Math.round((width * height) / 12000))
      flakes = Array.from({ length: count }, () => createFlake(false))
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (const flake of flakes) {
        flake.phase += 0.01
        flake.y += flake.speed
        flake.x += Math.sin(flake.phase) * flake.drift
        if (flake.y > height + 10) Object.assign(flake, createFlake(true))
        if (flake.x > width + 10) flake.x = -10
        if (flake.x < -10) flake.x = width + 10

        ctx.beginPath()
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(186, 214, 240, ${flake.opacity})`
        ctx.shadowColor = "rgba(120, 160, 200, 0.6)"
        ctx.shadowBlur = 2
        ctx.fill()
      }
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
