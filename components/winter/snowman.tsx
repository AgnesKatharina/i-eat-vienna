"use client"

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { X } from "lucide-react"

const delay = (s: number) => ({ animationDelay: `${s}s` })
const CX = 70
const VIEW_W = 140
const VIEW_H = 190
const BUILD_DURATION_MS = 5000
const SPIN_DURATION_MS = 2600

const BALLS = {
  bottom: { cy: 150, r: 30 },
  middle: { cy: 101, r: 21 },
  head: { cy: 66, r: 16 },
}

const SNOW_CAPS: { x1: number; x2: number; y: number; scale: number }[] = [
  { x1: 58, x2: 82, y: 30, scale: 0.45 },
  { x1: 49, x2: 57.5, y: 47.5, scale: 0.3 },
  { x1: 82.5, x2: 91, y: 47.5, scale: 0.3 },
  { x1: 24, x2: 116, y: 179, scale: 0.7 },
]

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function useSpin(active: boolean) {
  const [angle, setAngle] = useState(0)
  const spinning = useRef(false)
  const raf = useRef(0)

  const spin = useCallback(() => {
    if (spinning.current || prefersReducedMotion()) return
    spinning.current = true
    const start = performance.now()
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / SPIN_DURATION_MS)
      const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
      setAngle(eased * Math.PI * 2)
      if (p < 1) {
        raf.current = requestAnimationFrame(step)
      } else {
        setAngle(0)
        spinning.current = false
      }
    }
    raf.current = requestAnimationFrame(step)
  }, [])

  useEffect(() => {
    if (!active) return
    const first = setTimeout(spin, BUILD_DURATION_MS + 1500)
    const repeat = setInterval(spin, 20000)
    return () => {
      clearTimeout(first)
      clearInterval(repeat)
      cancelAnimationFrame(raf.current)
    }
  }, [active, spin])

  return { angle, spin }
}

function useBuilt(active: boolean) {
  const [built, setBuilt] = useState(false)
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => setBuilt(true), prefersReducedMotion() ? 0 : BUILD_DURATION_MS)
    return () => clearTimeout(timer)
  }, [active])
  return built
}

function capStyle(x1: number, x2: number, y: number): CSSProperties {
  return {
    left: `${(x1 / VIEW_W) * 100}%`,
    width: `${((x2 - x1) / VIEW_W) * 100}%`,
    top: `${(y / VIEW_H) * 100}%`,
  }
}

function SnowCaps() {
  return (
    <>
      {SNOW_CAPS.map((cap) => (
        <div
          key={`${cap.x1}-${cap.y}`}
          data-snow-cap
          data-snow-scale={cap.scale}
          aria-hidden="true"
          className="pointer-events-none absolute h-px"
          style={capStyle(cap.x1, cap.x2, cap.y)}
        />
      ))}
    </>
  )
}

function SnowmanFigure({ angle }: { angle: number }) {
  const id = useId().replace(/:/g, "")
  const snow = `snow-${id}`
  const carrot = `carrot-${id}`
  const coal = `coal-${id}`
  const scarf = `scarf-${id}`
  const wood = `wood-${id}`

  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  const frontOpacity = Math.max(0, Math.min(1, cos * 3))
  const squash = Math.max(Math.abs(cos), 0.001)

  const onBall = (r: number) => ({
    transform: `translate(${CX + sin * r * 0.9} 0) scale(${squash} 1) translate(${-CX} 0)`,
    opacity: frontOpacity,
  })
  const armsTransform = `translate(${CX} 0) scale(${Math.abs(cos) < 0.001 ? 0.001 : cos} 1) translate(${-CX} 0)`

  const noseBaseX = CX + sin * BALLS.head.r * 0.9
  const noseTipX = noseBaseX + 24 * Math.sin(angle + 1)
  const noseInFront = cos > -0.15
  const nose = (
    <g>
      <path d={`M${noseBaseX} 64.4 L${noseTipX} 67.6 L${noseBaseX} 69.6 Z`} fill={`url(#${carrot})`} />
      <path
        d={`M${noseBaseX + (noseTipX - noseBaseX) * 0.3} 65.4 l0.6 2.4 M${noseBaseX + (noseTipX - noseBaseX) * 0.6} 66.4 l0.4 1.6`}
        stroke="#c2410c"
        strokeWidth="0.6"
      />
    </g>
  )

  const ball = (cy: number, r: number) => (
    <>
      <circle cx={CX} cy={cy} r={r} fill={`url(#${snow})`} stroke="#c3d4e6" strokeWidth="0.8" />
      <ellipse cx={CX - r * 0.35} cy={cy - r * 0.4} rx={r * 0.28} ry={r * 0.18} fill="#ffffff" opacity="0.8" />
    </>
  )

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={snow} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="60%" stopColor="#eef4fb" />
          <stop offset="88%" stopColor="#d3e1f0" />
          <stop offset="100%" stopColor="#bfd1e5" />
        </radialGradient>
        <linearGradient id={carrot} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e8590c" />
          <stop offset="100%" stopColor="#ff922b" />
        </linearGradient>
        <radialGradient id={coal} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#5c5f66" />
          <stop offset="100%" stopColor="#1a1b1e" />
        </radialGradient>
        <linearGradient id={scarf} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e03131" />
          <stop offset="100%" stopColor="#a61e1e" />
        </linearGradient>
        <linearGradient id={wood} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8a5a30" />
          <stop offset="100%" stopColor="#5a3a1c" />
        </linearGradient>
      </defs>

      <ellipse cx={CX} cy="182" rx="48" ry="6" fill="#c9d9ea" opacity="0.7" className="sm-pop" style={delay(0)} />

      <g className="sm-roll" style={delay(0.2)}>
        {ball(BALLS.bottom.cy, BALLS.bottom.r)}
      </g>

      <g transform={armsTransform}>
        <g className="sm-pop" style={delay(1.7)}>
          <path
            d="M50 97 L28 83 M38 90.6 L32 96 M33 86.8 L28 78"
            stroke={`url(#${wood})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <g className="sm-pop" style={delay(1.9)}>
          <g className="sm-wave" style={delay(5)}>
            <path
              d="M90 97 L112 75 M105 82 L113 85 M109 78 L108 69 M112 75 L118 71"
              stroke={`url(#${wood})`}
              strokeWidth="2.6"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </g>
      </g>

      <g className="sm-drop" style={delay(1.1)}>
        {ball(BALLS.middle.cy, BALLS.middle.r)}
      </g>

      <g {...onBall(BALLS.middle.r)}>
        {[93, 101, 109].map((cy, i) => (
          <circle key={cy} cx={CX} cy={cy} r="2.4" fill={`url(#${coal})`} className="sm-pop" style={delay(2.2 + i * 0.12)} />
        ))}
      </g>

      {!noseInFront && (
        <g className="sm-pop" style={delay(3.2)}>
          {nose}
        </g>
      )}

      <g className="sm-drop" style={delay(2.6)}>
        {ball(BALLS.head.cy, BALLS.head.r)}
      </g>

      <g {...onBall(BALLS.head.r)}>
        <g className="sm-pop" style={delay(2.9)}>
          <circle cx="64" cy="62" r="2.1" fill={`url(#${coal})`} />
          <circle cx="76" cy="62" r="2.1" fill={`url(#${coal})`} />
          <circle cx="63.4" cy="61.3" r="0.6" fill="#ffffff" />
          <circle cx="75.4" cy="61.3" r="0.6" fill="#ffffff" />
        </g>
        {[
          [63, 71.6],
          [66.3, 73.5],
          [70, 74.2],
          [73.7, 73.5],
          [77, 71.6],
        ].map(([cx, cy], i) => (
          <circle key={cx} cx={cx} cy={cy} r="1.2" fill={`url(#${coal})`} className="sm-pop" style={delay(3.5 + i * 0.08)} />
        ))}
      </g>

      {noseInFront && (
        <g className="sm-pop" style={delay(3.2)}>
          {nose}
        </g>
      )}

      <g className="sm-pop" style={delay(4)}>
        <path d="M53 79 Q70 86 87 79 L87 84 Q70 91 53 84 Z" fill={`url(#${scarf})`} />
        <path d="M58 81.5 L58 86 M66 83.5 L66 88 M74 83.5 L74 88 M82 81.5 L82 86" stroke="#ffffff" strokeWidth="1.1" opacity="0.5" />
      </g>
      <g {...onBall(18)}>
        <g className="sm-pop" style={delay(4.1)}>
          <path d="M77 84 L82 104 L75 105 L72 86 Z" fill={`url(#${scarf})`} />
          <path d="M76 101.5 L82 100.5" stroke="#ffffff" strokeWidth="1.1" opacity="0.5" />
        </g>
      </g>

      <g className="sm-hat" style={delay(4.4)}>
        <ellipse cx={CX} cy="51" rx="21" ry="4" fill="#212529" />
        <path d="M57.5 51 L58 31 Q70 28.6 82 31 L82.5 51 Z" fill="#2b2f33" />
        <rect x="57.8" y="43" width="24.5" height="5" fill="#c92a2a" />
        <path d="M61 33 L61.4 42" stroke="#495057" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export function Snowman() {
  const [visible, setVisible] = useState(true)
  const built = useBuilt(visible)
  const { angle, spin } = useSpin(visible)
  if (!visible) return null

  return (
    <div className="group fixed bottom-4 left-4 z-30 hidden h-48 w-36 md:block">
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="absolute -right-1 top-0 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-muted-foreground opacity-0 shadow transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
        aria-label="Schneemann ausblenden"
      >
        <X className="h-4 w-4" />
      </button>
      <button type="button" onClick={spin} className="block h-full w-full cursor-pointer" aria-label="Schneemann drehen">
        <SnowmanFigure angle={angle} />
      </button>
      {built && <SnowCaps />}
    </div>
  )
}

export function InlineSnowman() {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const built = useBuilt(inView)
  const { angle, spin } = useSpin(inView)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold: 0.6 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className="relative mx-auto h-48 w-36">
      {inView && (
        <button type="button" onClick={spin} className="block h-full w-full" aria-label="Schneemann drehen">
          <SnowmanFigure angle={angle} />
        </button>
      )}
      {built && <SnowCaps />}
    </div>
  )
}
