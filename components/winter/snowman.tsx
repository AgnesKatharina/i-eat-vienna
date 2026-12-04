"use client"

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react"

export const SNOWMAN_VIEW_W = 140
export const SNOWMAN_VIEW_H = 190
export const SNOWMAN_GROUND_Y = 181
export const SNOWMAN_BODY_RIGHT_X = 102
export const SNOWMAN_BODY_LEFT_X = 38

const VIEW_W = SNOWMAN_VIEW_W
const VIEW_H = SNOWMAN_VIEW_H
const GROUND_Y = SNOWMAN_GROUND_Y
const BUILD_DURATION_MS = 5200
const MELT_DURATION_MS = 5800
const MOTION_CYCLE_S = 20
const ATTENTION_BLEND_S = 0.7
const TAU = Math.PI * 2

const HEAD_R = 18
const HEAD_CY = 62
const NOSE_ROOT_DY = 2
const NOSE_LENGTH = 15
const NOSE_WIDTH = 2.6
const NOSE_YAW = (36 * Math.PI) / 180
const NOSE_PITCH = (8 * Math.PI) / 180

const SNOW_CAPS: { x1: number; x2: number; y: number; scale: number }[] = [{ x1: 24, x2: 116, y: 176, scale: 0.7 }]

type Phase = "building" | "built" | "melting"
type Ids = { snow: string; carrot: string; coal: string; scarf: string }
type Body = { x: number; y: number; rot: number; sx: number; sy: number; r: number }
type Point = { x: number; y: number }

type Motion = {
  headTheta: number
  bodyTheta: number
  sway: number
  headTilt: number
  hop: number
  squash: number
  armLift: number
  wave: number
  hatTilt: number
  hatLift: number
  blink: number
}

const REST: Motion = {
  headTheta: 0,
  bodyTheta: 0,
  sway: 0,
  headTilt: 0,
  hop: 0,
  squash: 0,
  armLift: 0,
  wave: 0,
  hatTilt: 0,
  hatLift: 0,
  blink: 1,
}

const LOOK_AT_DOG: Motion = { ...REST, headTheta: 0.5, bodyTheta: 0.15, sway: 1.5, headTilt: 7 }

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
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const hump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)))

function keyed(t: number, keys: [number, number][]) {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [t0, v0] = keys[i - 1]
    const [t1, v1] = keys[i]
    if (t <= t1) return lerp(v0, v1, easeInOut((t - t0) / (t1 - t0)))
  }
  return keys[keys.length - 1][1]
}

function rotateAbout(p: Point, degrees: number, origin: Point): Point {
  const a = rad(degrees)
  const dx = p.x - origin.x
  const dy = p.y - origin.y
  return { x: origin.x + dx * Math.cos(a) - dy * Math.sin(a), y: origin.y + dx * Math.sin(a) + dy * Math.cos(a) }
}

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

const SPIN_START = 10.5
const SPIN_TAKEOFF = 11
const SPIN_LAND = 11.9
const HEAD_LAG_S = 0.13

function spinAngle(c: number) {
  if (c < SPIN_START) return 0
  if (c < SPIN_TAKEOFF) return -0.45 * easeInOut((c - SPIN_START) / (SPIN_TAKEOFF - SPIN_START))
  if (c < SPIN_LAND) {
    const u = (c - SPIN_TAKEOFF) / (SPIN_LAND - SPIN_TAKEOFF)
    return -0.45 + (TAU + 0.45) * (1 - (1 - u) ** 3)
  }
  return TAU
}

function snowmanMotion(t: number): Motion {
  const c = t % MOTION_CYCLE_S
  const m: Motion = { ...REST }

  m.sway = 1.2 * Math.sin(t * 1.4)
  m.headTilt = 1.8 * Math.sin(t * 1.1 + 0.7)
  m.squash = 0.012 * Math.sin(t * 2.2)
  m.blink = t % 3.7 < 0.14 || (t % 11 > 5.3 && t % 11 < 5.42) ? 0.15 : 1

  const waveEnv = hump(c, 0.6, 3.4)
  m.wave = -18 * Math.sin((c - 0.8) * Math.PI * 2.6) * clamp01((c - 0.8) * 3) * clamp01((3.2 - c) * 3)
  m.headTilt += 5 * waveEnv
  m.sway += 2.5 * waveEnv

  const lookKeys: [number, number][] = [
    [4.5, 0],
    [5.1, -0.9],
    [5.9, -0.9],
    [6.7, 0.85],
    [7.4, 0.85],
    [8, 0],
  ]
  m.headTheta += keyed(c, lookKeys)
  m.bodyTheta += 0.3 * keyed(c - 0.18, lookKeys)
  m.headTilt += keyed(c, [
    [4.5, 0],
    [5.1, -4],
    [5.9, -4],
    [6.7, 7],
    [7.4, 7],
    [8, 0],
  ])

  const body = spinAngle(c)
  m.bodyTheta += body
  const settle = c - (SPIN_LAND + HEAD_LAG_S)
  m.headTheta += spinAngle(c - HEAD_LAG_S) + (settle > 0 ? 0.3 * Math.sin(settle * 10) * Math.exp(-settle * 3.5) : 0)
  if (c >= SPIN_START && c < SPIN_TAKEOFF) m.squash += 0.07 * easeInOut((c - SPIN_START) / 0.5)
  if (c >= SPIN_TAKEOFF && c < SPIN_LAND) {
    const u = (c - SPIN_TAKEOFF) / (SPIN_LAND - SPIN_TAKEOFF)
    m.hop += 18 * 4 * u * (1 - u)
    m.squash += 0.07 * (1 - clamp01((c - SPIN_TAKEOFF) / 0.12)) - 0.04 * hump(c, SPIN_TAKEOFF, SPIN_LAND)
  }
  m.squash += 0.1 * hump(c, SPIN_LAND, 12.3) - 0.03 * hump(c, 12.3, 12.7)
  m.armLift += 35 * hump(c, 10.9, 12.1)
  m.hatLift += 7 * hump(c, 11.15, 12.05)
  m.hatTilt += 14 * Math.sin((c - 11.1) * 9) * hump(c, 11.1, 12.6)

  const env = clamp01((c - 15) / 0.4) * clamp01((18.5 - c) / 0.4)
  if (env > 0) {
    const beat = (c - 15) * TAU * 1.6
    m.sway += 7 * Math.sin(beat) * env
    m.headTilt -= 6 * Math.sin(beat) * env
    m.hop += 2.5 * Math.abs(Math.sin(beat)) * env
    m.bodyTheta += 0.3 * Math.sin(beat / 2) * env
    m.headTheta += (0.3 * Math.sin(beat / 2) - 0.4 * Math.sin(beat / 2 + 0.6)) * env
    m.armLift += 18 * Math.abs(Math.sin(beat)) * env
    m.wave -= 12 * Math.sin(beat) * env
    m.hatTilt += 5 * Math.sin(beat + 0.5) * env
  }

  return m
}

function mixMotion(a: Motion, b: Motion, k: number): Motion {
  if (k <= 0) return a
  const out = { ...a }
  for (const key of Object.keys(a) as (keyof Motion)[]) {
    const from = key === "headTheta" || key === "bodyTheta" ? wrapAngle(a[key]) : a[key]
    out[key] = lerp(from, b[key], k)
  }
  out.blink = a.blink
  return out
}

function noseGeometry(theta: number) {
  const rootZ = Math.sqrt(HEAD_R * HEAD_R - NOSE_ROOT_DY * NOSE_ROOT_DY)
  const dir = {
    x: Math.sin(NOSE_YAW) * Math.cos(NOSE_PITCH),
    y: Math.sin(NOSE_PITCH),
    z: Math.cos(NOSE_YAW) * Math.cos(NOSE_PITCH),
  }
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const root = { x: 70 + rootZ * s, y: HEAD_CY + NOSE_ROOT_DY, z: rootZ * c }
  const dirX = dir.x * c + dir.z * s
  const facing = -dir.x * s + dir.z * c
  const tip = { x: root.x + NOSE_LENGTH * dirX, y: root.y + NOSE_LENGTH * dir.y }
  return { root, tip, facing }
}

export function snowmanNoseGrabPoint(): Point {
  const { root, tip } = noseGeometry(LOOK_AT_DOG.headTheta)
  const mid = { x: lerp(root.x, tip.x, 0.55), y: lerp(root.y, tip.y, 0.55) }
  const tilted = rotateAbout(mid, LOOK_AT_DOG.headTilt, { x: 70, y: 80 })
  return rotateAbout(tilted, LOOK_AT_DOG.sway, { x: 70, y: 124 })
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export function useSnowmanLifecycle(active: boolean) {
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

function Nose({ ids, theta }: { ids: Ids; theta: number }) {
  const { root, tip, facing } = noseGeometry(theta)
  const vx = tip.x - root.x
  const vy = tip.y - root.y
  const len = Math.hypot(vx, vy) || 1
  const nx = -vy / len
  const ny = vx / len
  const w = NOSE_WIDTH
  const angle = (Math.atan2(vy, vx) * 180) / Math.PI
  const base = (
    <ellipse
      cx={root.x}
      cy={root.y}
      rx={w * Math.max(0.22, Math.abs(facing))}
      ry={w}
      transform={`rotate(${angle} ${root.x} ${root.y})`}
      fill="#d9480f"
    />
  )
  const ridge = (f: number) => {
    const px = root.x + vx * f
    const py = root.y + vy * f
    const hw = w * (1 - f)
    return `M${px + nx * hw * 0.9} ${py + ny * hw * 0.9} L${px - nx * hw * 0.3} ${py - ny * hw * 0.3}`
  }
  const cone = (
    <>
      <path
        d={`M${root.x + nx * w} ${root.y + ny * w} L${tip.x} ${tip.y} L${root.x - nx * w} ${root.y - ny * w} Z`}
        fill={`url(#${ids.carrot})`}
      />
      {len > 5 && <path d={`${ridge(0.35)} ${ridge(0.62)}`} stroke="#c2410c" strokeWidth="0.55" strokeLinecap="round" />}
    </>
  )
  return facing >= 0 ? (
    <>
      {base}
      {cone}
    </>
  ) : (
    <>
      {cone}
      {base}
    </>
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

function LiveFigure({ ids, m, building, noseStolen }: { ids: Ids; m: Motion; building: boolean; noseStolen: boolean }) {
  const anim = (className: string, d: number) => (building ? { className, style: delay(d) } : {})
  const figure = `translate(0 ${-m.hop}) translate(70 ${GROUND_Y}) scale(${1 + m.squash * 0.6} ${1 - m.squash}) translate(-70 ${-GROUND_Y})`
  const upper = `${figure} rotate(${m.sway} 70 124)`
  const head = `${upper} rotate(${m.headTilt} 70 80)`
  const hat = `${head} translate(0 ${-m.hatLift}) rotate(${m.hatTilt} 70 44)`

  const bodyCos = Math.cos(m.bodyTheta)
  const bodySin = Math.sin(m.bodyTheta)
  const nose = noseGeometry(m.headTheta)
  const tail = projectOnSphere(70, 17, 5, 0, m.bodyTheta)
  const hatStripe = projectOnSphere(70, 13.5, -10, 0, m.headTheta)

  const leftArm = (
    <g transform={upper}>
      <g {...anim("sm-pop", 1.7)}>
        <g transform={`translate(${70 - 22 * bodyCos} 98) scale(${bodyCos} 1) rotate(${m.armLift})`}>
          <path d={LEFT_ARM} stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>
      </g>
    </g>
  )
  const rightArm = (
    <g transform={upper}>
      <g {...anim("sm-pop", 1.9)}>
        <g transform={`translate(${70 + 22 * bodyCos} 98) scale(${bodyCos} 1) rotate(${m.wave - m.armLift})`}>
          <path d={RIGHT_ARM} stroke="#6b4423" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>
      </g>
    </g>
  )
  const scarfTail = (
    <g transform={`translate(${tail.x} 85) scale(${0.35 + 0.65 * Math.abs(tail.z)} 1) rotate(${-m.sway * 0.8 + m.hop * 0.6})`}>
      <path d={SCARF_TAIL} fill={`url(#${ids.scarf})`} />
      <path d="M2 18 L8 17" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
    </g>
  )
  const carrot = !noseStolen && (
    <g transform={head}>
      <g {...anim("sm-pop", 3.2)}>
        <Nose ids={ids} theta={m.headTheta} />
      </g>
    </g>
  )
  const coal = (x: number, y: number, r: number, z: number, key: string | number, d: number, shine = false, ry = r) =>
    z > 0.05 && (
      <g key={key} {...anim("sm-pop", d)}>
        <ellipse cx={x} cy={y} rx={r * (0.35 + 0.65 * z)} ry={ry} fill={`url(#${ids.coal})`} />
        {shine && ry > r * 0.5 && <circle cx={x - 0.7 * z} cy={y - 0.8} r="0.7" fill="#ffffff" />}
      </g>
    )

  return (
    <>
      <ellipse
        cx="70"
        cy={GROUND_Y}
        rx={52 * (1 - m.hop / 70)}
        ry="7"
        fill="#c9d9ea"
        opacity={0.7 * (1 - m.hop / 50)}
        {...anim("sm-pop", 0)}
      />

      {bodySin < 0 && leftArm}
      {bodySin > 0 && rightArm}

      <g transform={figure}>
        <g {...anim("sm-roll", 0.2)}>
          <circle cx="70" cy="150" r="32" fill={`url(#${ids.snow})`} />
          <ellipse cx="70" cy="122" rx="18" ry="4" fill="#b9cce2" opacity="0.5" />
        </g>
      </g>

      {tail.z < 0 && (
        <g transform={upper}>
          <g {...anim("sm-pop", 4)}>{scarfTail}</g>
        </g>
      )}

      <g transform={upper}>
        <g {...anim("sm-drop", 1.1)}>
          <circle cx="70" cy="102" r="23" fill={`url(#${ids.snow})`} />
          <ellipse cx="70" cy="82" rx="13" ry="3" fill="#b9cce2" opacity="0.5" />
        </g>
      </g>

      {bodySin >= 0 && leftArm}
      {bodySin <= 0 && rightArm}

      <g transform={upper}>
        {BUTTONS.map((dy, i) => {
          const p = projectOnSphere(70, 23, 0, dy, m.bodyTheta)
          return coal(p.x, 102 + dy, 2.6, p.z, `b${dy}`, 2.2 + i * 0.12)
        })}
      </g>

      {nose.root.z <= 0 && carrot}

      <g transform={head}>
        <g {...anim("sm-drop", 2.6)}>
          <circle cx="70" cy={HEAD_CY} r={HEAD_R} fill={`url(#${ids.snow})`} />
          {EYES.map((dx) => {
            const p = projectOnSphere(70, HEAD_R, dx, -4, m.headTheta)
            return coal(p.x, 58, 2.3, p.z, `e${dx}`, 0, true, 2.3 * m.blink)
          })}
        </g>
      </g>

      {nose.root.z > 0 && carrot}

      <g transform={head}>
        {MOUTH.map(([dx, dy], i) => {
          const p = projectOnSphere(70, HEAD_R, dx, dy, m.headTheta)
          return coal(p.x, HEAD_CY + dy, 1.4, p.z, `m${dx}`, 3.5 + i * 0.08)
        })}
      </g>

      <g transform={upper}>
        <g {...anim("sm-pop", 4)}>
          <path d={SCARF_BAND} fill={`url(#${ids.scarf})`} />
          {SCARF_STRIPES.map((dx) => {
            const p = projectOnSphere(70, 19, dx, 0, m.bodyTheta)
            const y = Math.abs(dx) > 8 ? 81 : 83
            return p.z > 0.1 && <path key={dx} d={`M${p.x} ${y} L${p.x} ${y + 5}`} stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
          })}
          {tail.z >= 0 && scarfTail}
        </g>
      </g>

      <g transform={hat}>
        <g {...anim("sm-hat", 4.4)}>
          <Hat />
          {hatStripe.z > 0.1 && (
            <path d={`M${hatStripe.x} 24 L${hatStripe.x + 0.5} 37`} stroke="#495057" strokeWidth="1.5" strokeLinecap="round" />
          )}
        </g>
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

function MeltFigure({ ids, t, noseStolen }: { ids: Ids; t: number; noseStolen: boolean }) {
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

        {!noseStolen && (
          <Carrot
            ids={ids}
            rootX={lerp(70, 50, easeOut(carrotK))}
            rootY={lerp(HEAD_CY + NOSE_ROOT_DY, GROUND_Y - 2.5, easeIn(carrotK))}
            length={lerp(9, 18, carrotK)}
            angle={lerp(13, 8, carrotK)}
          />
        )}

        <g transform={`translate(${44 * easeOut(hatK)} ${hatDy}) rotate(${22 * hatK} 70 46)`}>
          <Hat />
        </g>
      </g>
    </>
  )
}

type StageProps = ReturnType<typeof useSnowmanLifecycle> & {
  active: boolean
  noseStolen: boolean
  attention: boolean
}

export function SnowmanStage({ active, phase, buildKey, melt, noseStolen, attention }: StageProps) {
  const uid = useId().replace(/:/g, "")
  const ids: Ids = { snow: `snow-${uid}`, carrot: `carrot-${uid}`, coal: `coal-${uid}`, scarf: `scarf-${uid}` }
  const [reduced] = useState(prefersReducedMotion)
  const animating = active && phase !== "building" && !reduced
  const elapsed = useElapsedSeconds(animating, `${phase}-${buildKey}`)
  const elapsedRef = useRef(elapsed)
  elapsedRef.current = elapsed
  const [focus, setFocus] = useState({ on: false, since: -10 })

  useEffect(() => {
    setFocus({ on: attention, since: elapsedRef.current })
  }, [attention])

  const focusK = easeInOut((elapsed - focus.since) / ATTENTION_BLEND_S)
  const focusBlend = focus.on ? focusK : 1 - focusK
  const motion = phase === "built" && !reduced ? mixMotion(snowmanMotion(elapsed), LOOK_AT_DOG, focusBlend) : REST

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
              <MeltFigure ids={ids} t={elapsed} noseStolen={noseStolen} />
            ) : (
              <LiveFigure ids={ids} m={motion} building={phase === "building"} noseStolen={noseStolen} />
            )}
          </svg>
        </button>
      )}
      {phase === "built" && <SnowCaps />}
    </>
  )
}
