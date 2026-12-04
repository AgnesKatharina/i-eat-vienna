"use client"

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { X } from "lucide-react"

const VIEW_W = 140
const VIEW_H = 190
const GROUND_Y = 181
const BUILD_DURATION_MS = 5200
const MELT_DURATION_MS = 5800
const TURN_CYCLE_S = 16
const TURN_START_S = 10
const TURN_LENGTH_S = 4
const WAVE_CYCLE_S = 7
const WAVE_LENGTH_S = 2.4

const SNOW_CAPS: { x1: number; x2: number; y: number; scale: number }[] = [{ x1: 24, x2: 116, y: 176, scale: 0.7 }]

type Phase = "building" | "built" | "melting"
type Ids = { snow: string; carrot: string; coal: string; scarf: string }
type Body = { x: number; y: number; rot: number; sx: number; sy: number; r: number }

const delay = (s: number) => ({ animationDelay: `${s}s` })
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const easeIn = (v: number) => clamp01(v) ** 2
const easeOut = (v: number) => 1 - (1 - clamp01(v)) ** 2
const easeInOut = (v: number) => {
  const x = clamp01(v)
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2
}
const rad = (deg: number) => (deg * Math.PI) / 180

const RIGHT_ARM = "M0 0 L22 -22 M15 -15 L23 -12 M19 -19 L18 -28 M22 -22 L28 -26"
const LEFT_ARM = "M0 0 L-20 -14 M-12 -8.5 L-18 -3 M-16 -11.2 L-21 -20"
const SCARF_BAND = "M52 78 Q70 86 88 78 L88 84 Q70 92 52 84 Z"
const SCARF_TAIL = "M3 -1 L9 21 L1 22 L-3 1 Z"
const EYES = [-7, 7]
const MOUTH: [number, number][] = [
  [-9, 7.5],
  [-5.5, 10],
  [-1.5, 11.2],
  [2.5, 11],
  [6.5, 9],
]
const BUTTONS = [-9, 2, 13]
const SCARF_STRIPES = [-12, -4, 4, 12]

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function useSnowmanLifecycle(active: boolean) {
  const [phase, setPhase] = useState<Phase>("building")
  const [buildKey, setBuildKey] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (!active || phase !== "building") return
    timer.current = setTimeout(() => setPhase("built"), prefersReducedMotion() ? 0 : BUILD_DURATION_MS)
    return () => clearTimeout(timer.current)
  }, [active, phase, buildKey])

  const melt = useCallback(() => {
    if (phase === "melting") return
    clearTimeout(timer.current)
    setPhase("melting")
    timer.current = setTimeout(
      () => {
        setBuildKey((k) => k + 1)
        setPhase("building")
      },
      prefersReducedMotion() ? 300 : MELT_DURATION_MS,
    )
  }, [phase])

  useEffect(() => () => clearTimeout(timer.current), [])

  return { phase, buildKey, melt }
}

function useElapsedSeconds(running: boolean, resetKey: string) {
  const [state, setState] = useState({ key: resetKey, value: 0 })

  useEffect(() => {
    if (!running) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      setState({ key: resetKey, value: (now - start) / 1000 })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running, resetKey])

  return state.key === resetKey ? state.value : 0
}

function projectOnSphere(cx: number, r: number, dx: number, dy: number, theta: number) {
  const reff = Math.sqrt(Math.max(r * r - dy * dy, 1))
  const angle = theta + Math.asin(Math.max(-1, Math.min(1, dx / reff)))
  return { x: cx + reff * Math.sin(angle), z: Math.cos(angle) }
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

function SnowDefs({ ids }: { ids: Ids }) {
  return (
    <defs>
      <radialGradient id={ids.snow} cx="38%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#f1f6fc" />
        <stop offset="85%" stopColor="#d6e3f1" />
        <stop offset="100%" stopColor="#b9cce2" />
      </radialGradient>
      <linearGradient id={ids.carrot} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#e8590c" />
        <stop offset="100%" stopColor="#ff922b" />
      </linearGradient>
      <radialGradient id={ids.coal} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#5c5f66" />
        <stop offset="100%" stopColor="#1a1b1e" />
      </radialGradient>
      <linearGradient id={ids.scarf} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e03131" />
        <stop offset="100%" stopColor="#a61e1e" />
      </linearGradient>
    </defs>
  )
}

function Carrot({ ids, rootX, rootY, length, angle = 0 }: { ids: Ids; rootX: number; rootY: number; length: number; angle?: number }) {
  const ridge = (f: number) => `M${length * f} ${-2.2 + f * 2} L${length * f + 0.6} ${2.1 - f * 0.6}`
  return (
    <g transform={`translate(${rootX} ${rootY}) rotate(${angle})`}>
      <path d={`M0 -2.5 L${length} 1.5 L0 2.5 Z`} fill={`url(#${ids.carrot})`} />
      <circle cx="0" cy="0" r="2.5" fill="#e8590c" />
      {length > 6 && <path d={`${ridge(0.35)} ${ridge(0.65)}`} stroke="#c2410c" strokeWidth="0.6" />}
    </g>
  )
}

function Hat() {
  return (
    <>
      <ellipse cx="70" cy="46" rx="22" ry="4.5" fill="#212529" />
      <path d="M56 46 L57 22 Q70 19 83 22 L84 46 Z" fill="#2b2f33" />
      <rect x="56.5" y="38" width="27.3" height="5" fill="#c92a2a" />
    </>
  )
}

function carrotPose(theta: number) {
  const angle = theta + 0.55
  const sin = Math.sin(angle)
  return { rootX: 70 + 14 * sin, length: 22 * sin, z: Math.cos(angle) }
}

function LiveFigure({ ids, theta, wave, building }: { ids: Ids; theta: number; wave: number; building: boolean }) {
  const anim = (className: string, d: number) => (building ? { className, style: delay(d) } : {})
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)
  const nose = carrotPose(theta)
  const tail = projectOnSphere(70, 17, 5, 0, theta)
  const hatStripe = projectOnSphere(70, 13.5, -10, 0, theta)

  const leftArm = (
    <g {...anim("sm-pop", 1.7)}>
      <g transform={`translate(${70 - 22 * cos} 98) scale(${cos} 1)`}>
        <path d={LEFT_ARM} stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </g>
    </g>
  )
  const rightArm = (
    <g {...anim("sm-pop", 1.9)}>
      <g transform={`translate(${70 + 22 * cos} 98) scale(${cos} 1) rotate(${wave})`}>
        <path d={RIGHT_ARM} stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      </g>
    </g>
  )
  const scarfTail = (
    <g transform={`translate(${tail.x} 85) scale(${0.35 + 0.65 * Math.abs(tail.z)} 1)`}>
      <path d={SCARF_TAIL} fill={`url(#${ids.scarf})`} />
      <path d="M2 18 L8 17" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
    </g>
  )
  const carrot = (
    <g {...anim("sm-pop", 3.2)}>
      <Carrot ids={ids} rootX={nose.rootX} rootY={64.5} length={nose.length} />
    </g>
  )
  const coal = (x: number, y: number, r: number, z: number, key: string | number, d: number, shine = false) =>
    z > 0.05 && (
      <g key={key} {...anim("sm-pop", d)}>
        <ellipse cx={x} cy={y} rx={r * (0.35 + 0.65 * z)} ry={r} fill={`url(#${ids.coal})`} />
        {shine && <circle cx={x - 0.7 * z} cy={y - 0.8} r="0.7" fill="#ffffff" />}
      </g>
    )

  return (
    <>
      <ellipse cx="70" cy={GROUND_Y} rx="52" ry="7" fill="#c9d9ea" opacity="0.7" {...anim("sm-pop", 0)} />

      {sin > 0 && leftArm}
      {sin < 0 && rightArm}

      <g {...anim("sm-roll", 0.2)}>
        <circle cx="70" cy="150" r="32" fill={`url(#${ids.snow})`} />
        <ellipse cx="70" cy="122" rx="18" ry="4" fill="#b9cce2" opacity="0.5" />
      </g>

      {tail.z < 0 && <g {...anim("sm-pop", 4)}>{scarfTail}</g>}

      <g {...anim("sm-drop", 1.1)}>
        <circle cx="70" cy="102" r="23" fill={`url(#${ids.snow})`} />
        <ellipse cx="70" cy="82" rx="13" ry="3" fill="#b9cce2" opacity="0.5" />
      </g>

      {sin <= 0 && leftArm}
      {sin >= 0 && rightArm}

      {BUTTONS.map((dy, i) => {
        const p = projectOnSphere(70, 23, 0, dy, theta)
        return coal(p.x, 102 + dy, 2.6, p.z, `b${dy}`, 2.2 + i * 0.12)
      })}

      {nose.z < 0 && carrot}

      <g {...anim("sm-drop", 2.6)}>
        <circle cx="70" cy="62" r="18" fill={`url(#${ids.snow})`} />
        {EYES.map((dx) => {
          const p = projectOnSphere(70, 18, dx, -4, theta)
          return coal(p.x, 58, 2.3, p.z, `e${dx}`, 0, true)
        })}
      </g>

      {nose.z >= 0 && carrot}

      {MOUTH.map(([dx, dy], i) => {
        const p = projectOnSphere(70, 18, dx, dy, theta)
        return coal(p.x, 62 + dy, 1.4, p.z, `m${dx}`, 3.5 + i * 0.08)
      })}

      <g {...anim("sm-pop", 4)}>
        <path d={SCARF_BAND} fill={`url(#${ids.scarf})`} />
        {SCARF_STRIPES.map((dx) => {
          const p = projectOnSphere(70, 19, dx, 0, theta)
          const y = Math.abs(dx) > 8 ? 81 : 83
          return p.z > 0.1 && <path key={dx} d={`M${p.x} ${y} L${p.x} ${y + 5}`} stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
        })}
        {tail.z >= 0 && scarfTail}
      </g>

      <g {...anim("sm-hat", 4.4)}>
        <Hat />
        {hatStripe.z > 0.1 && (
          <path d={`M${hatStripe.x} 24 L${hatStripe.x + 0.5} 37`} stroke="#495057" strokeWidth="1.5" strokeLinecap="round" />
        )}
      </g>
    </>
  )
}

function bodyPoint(b: Body, dx: number, dy: number) {
  const c = Math.cos(b.rot)
  const s = Math.sin(b.rot)
  const rx = dx * c - dy * s
  const ry = dx * s + dy * c
  return { x: b.x + rx * b.sx, y: Math.min(GROUND_Y - 1, b.y + b.r * (1 - b.sy) + ry * b.sy) }
}

function MeltFigure({ ids, t }: { ids: Ids; t: number }) {
  const melt = easeInOut((t - 1) / 2.6)
  const squash = (b: Omit<Body, "sx" | "sy">): Body => ({ ...b, sx: 1 + 0.55 * melt, sy: 1 - 0.9 * melt })

  const headK = clamp01((t - 0.1) / 0.65)
  const head = squash({ x: 70 - 36 * easeOut(headK), y: lerp(62, GROUND_Y - 18, easeIn(headK)), rot: rad(-150 * headK), r: 18 })
  const middleK = clamp01((t - 0.3) / 0.55)
  const middle = squash({ x: 70 + 30 * easeOut(middleK), y: lerp(102, GROUND_Y - 23, easeIn(middleK)), rot: rad(90 * middleK), r: 23 })
  const bottom = squash({ x: 70, y: 149, rot: 0, r: 32 })

  const slushOpacity = 1 - easeInOut((t - 3.1) / 0.7)
  const spread = easeOut((t - 0.9) / 2.9)
  const evaporate = easeInOut((t - 4.7) / 1)
  const itemsOpacity = 1 - evaporate

  const hatK = clamp01(t / 0.75)
  const hatDy = Math.min(133, -60 * t + 320 * t * t)
  const carrotK = clamp01((t - 0.12) / 0.6)
  const armK = clamp01((t - 0.05) / 0.6)
  const armY = lerp(98, GROUND_Y - 3, easeIn(armK))
  const scarfK = clamp01((t - 0.25) / 0.35)
  const scarfDy = 32 * easeIn(scarfK) + 64 * (1 - bottom.sy)

  const ball = (b: Body, key: string) => {
    const cy = b.y + b.r * (1 - b.sy)
    return (
      <g key={key} opacity={slushOpacity}>
        <ellipse cx={b.x} cy={cy} rx={b.r * b.sx} ry={b.r * b.sy} fill={`url(#${ids.snow})`} />
        <ellipse cx={b.x} cy={cy} rx={b.r * b.sx} ry={b.r * b.sy} fill="#9cc3e8" opacity={0.55 * melt} />
      </g>
    )
  }
  const coal = (p: { x: number; y: number }, r: number, key: string) => (
    <circle key={key} cx={p.x} cy={p.y} r={r} fill={`url(#${ids.coal})`} />
  )

  return (
    <>
      <ellipse cx="70" cy={GROUND_Y} rx="52" ry="7" fill="#c9d9ea" opacity={0.7 * (1 - spread)} />
      <g opacity={1 - evaporate * 0.9}>
        <ellipse cx="72" cy={GROUND_Y} rx={(18 + 48 * spread) * (1 - 0.8 * evaporate)} ry={(2.5 + 5.5 * spread) * (1 - 0.8 * evaporate)} fill="#a9cbec" opacity={0.85 * spread} />
        <ellipse cx="62" cy={GROUND_Y - 1.5} rx={(8 + 22 * spread) * (1 - 0.8 * evaporate)} ry={(0.8 + 1.6 * spread) * (1 - 0.8 * evaporate)} fill="#e7f2fc" opacity={0.8 * spread} />
      </g>

      {ball(bottom, "bottom")}
      {ball(middle, "middle")}
      {ball(head, "head")}

      <g opacity={itemsOpacity}>
        <g transform={`translate(0 ${scarfDy}) translate(70 85) scale(${1 + 0.3 * melt} ${1 - 0.3 * melt}) translate(-70 -85)`}>
          <path d={SCARF_BAND} fill={`url(#${ids.scarf})`} />
          <path d={SCARF_TAIL} transform="translate(79 85)" fill={`url(#${ids.scarf})`} />
        </g>

        {BUTTONS.map((dy) => coal(bodyPoint(middle, 0, dy), 2.6, `b${dy}`))}
        {EYES.map((dx) => coal(bodyPoint(head, dx, -4), 2.3, `e${dx}`))}
        {MOUTH.map(([dx, dy]) => coal(bodyPoint(head, dx, dy), 1.4, `m${dx}`))}

        <g transform={`translate(${48 - 12 * easeOut(armK)} ${armY}) rotate(${-35 * armK})`}>
          <path d={LEFT_ARM} stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>
        <g transform={`translate(${92 + 10 * easeOut(armK)} ${armY}) rotate(${45 * armK})`}>
          <path d={RIGHT_ARM} stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>

        <Carrot
          ids={ids}
          rootX={lerp(77.3, 50, easeOut(carrotK))}
          rootY={lerp(64.5, GROUND_Y - 2.5, easeIn(carrotK))}
          length={lerp(11.5, 20, carrotK)}
          angle={12 * carrotK}
        />

        <g transform={`translate(${44 * easeOut(hatK)} ${hatDy}) rotate(${22 * hatK} 70 46)`}>
          <Hat />
        </g>
      </g>
    </>
  )
}

function SnowmanStage({ active, phase, buildKey, melt }: { active: boolean } & ReturnType<typeof useSnowmanLifecycle>) {
  const uid = useId().replace(/:/g, "")
  const ids: Ids = { snow: `snow-${uid}`, carrot: `carrot-${uid}`, coal: `coal-${uid}`, scarf: `scarf-${uid}` }
  const [reduced] = useState(prefersReducedMotion)
  const animating = active && phase !== "building" && !reduced
  const elapsed = useElapsedSeconds(animating, `${phase}-${buildKey}`)

  const cycle = (elapsed + TURN_CYCLE_S - 6) % TURN_CYCLE_S
  const turning = phase === "built" && cycle >= TURN_START_S && cycle < TURN_START_S + TURN_LENGTH_S
  const theta = turning ? 2 * Math.PI * easeInOut((cycle - TURN_START_S) / TURN_LENGTH_S) : 0
  const waving = phase === "built" && !turning && elapsed % WAVE_CYCLE_S < WAVE_LENGTH_S
  const wave = waving ? -16 * Math.sin((elapsed % WAVE_CYCLE_S) * Math.PI * 2.5) : 0

  return (
    <>
      {active && (
        <button
          type="button"
          onClick={melt}
          disabled={phase === "melting"}
          className="relative block h-full w-full cursor-pointer"
          aria-label="Schneemann schmelzen lassen und neu bauen"
        >
          <svg key={buildKey} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="h-full w-full overflow-visible" aria-hidden="true">
            <SnowDefs ids={ids} />
            {phase === "melting" ? (
              <MeltFigure ids={ids} t={elapsed} />
            ) : (
              <LiveFigure ids={ids} theta={theta} wave={wave} building={phase === "building"} />
            )}
          </svg>
        </button>
      )}
      {phase === "built" && <SnowCaps />}
    </>
  )
}

export function Snowman() {
  const [visible, setVisible] = useState(true)
  const lifecycle = useSnowmanLifecycle(visible)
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
      <SnowmanStage active {...lifecycle} />
    </div>
  )
}

export function InlineSnowman() {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const lifecycle = useSnowmanLifecycle(inView)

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
      <SnowmanStage active={inView} {...lifecycle} />
    </div>
  )
}
