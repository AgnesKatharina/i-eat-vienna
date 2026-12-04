"use client"

import { useEffect, useRef, useState } from "react"

export type SceneGeometry = {
  dogScale: number
  groundY: number
  snowmanLeft: number
  snowmanRight: number
  nose: { x: number; y: number }
  peeTarget: { x: number; y: number }
}

type Action = "sit" | "steal" | "pee"

type Breed = {
  id: string
  action: Action
  speed: number
  bob: number
  body: string
  shade: string
  saddle?: string
  chest?: string
  head: string
  cap?: string
  muzzle: string
  ear: string
  legs: string
  points?: string
  tail: string
  floppyEars?: boolean
  bushyTail?: boolean
  wag: (t: number, moving: boolean) => number
  tongue: (t: number, moving: boolean, gait: number) => number
}

const DOGS: Breed[] = [
  {
    id: "dobermann",
    action: "sit",
    speed: 200,
    bob: 0.5,
    body: "#6a3526",
    shade: "#4a2419",
    head: "#6a3526",
    muzzle: "#6a3526",
    ear: "#53291d",
    legs: "#6a3526",
    points: "#a5603a",
    tail: "#5c2e21",
    floppyEars: true,
    wag: (t, moving) => (moving ? 16 * Math.sin(t * 15) : 22 * Math.sin(t * 19) + 6 * Math.sin(t * 7)),
    tongue: (t, moving) => (moving ? 0.5 + 0.35 * Math.sin(t * 9 + 1) : 0.6 + 0.3 * Math.sin(t * 13)),
  },
  {
    id: "grey",
    action: "steal",
    speed: 230,
    bob: 1.1,
    body: "#8f8b84",
    shade: "#66625c",
    saddle: "#3e3c39",
    chest: "#b9b3a7",
    head: "#7e7a73",
    cap: "#4a4844",
    muzzle: "#2b2a27",
    ear: "#353330",
    legs: "#cbc5b8",
    tail: "#4a4844",
    bushyTail: true,
    wag: (t, moving) => (moving ? 20 * Math.sin(t * 9) : 30 * Math.sin(t * 11) * (0.7 + 0.3 * Math.sin(t * 1.3))),
    tongue: (t, moving) => (moving ? (Math.sin(t * 2.8) + 1) / 2 : 0.45 + 0.45 * Math.max(0, Math.sin(t * 2.2))),
  },
  {
    id: "blacktan",
    action: "pee",
    speed: 180,
    bob: 0.8,
    body: "#e2cfa9",
    shade: "#b49e78",
    saddle: "#1f1f1f",
    chest: "#efe2c6",
    head: "#e2cfa9",
    cap: "#1f1f1f",
    muzzle: "#2a2622",
    ear: "#1f1f1f",
    legs: "#ebdcbd",
    tail: "#262626",
    bushyTail: true,
    wag: (t) => 12 * Math.sin(t * 12) + 10 * Math.sin(t * 5.5),
    tongue: (t, moving, gait) => (moving ? 0.7 + 0.3 * Math.sin(gait * 2) : 0.2 + 0.8 * ((Math.sin(t * 1.7) + 1) / 2) ** 2),
  },
]

const LAST_DOG_KEY = "ieatvienna-winter-dog"
const VIEW_W = 80
const VIEW_H = 50
const GROUND = 48
const LEG = 11
const STRIDE_VB = 33
const ENTER_DELAY_S = 4.8
const HIP_VB = { x: 54, y: 25 }
const MOUTH_VB = { x: 8, y: 17.6 }
const JUMP_PITCH = 28
const TURN_S = 0.75
const STEAL_LANDED_S = 1.8

type Point = { x: number; y: number }
type Angles = { upper: number; lower: number }
type Pose = {
  gait: number
  stride: number
  bob: number
  sit: number
  crouch: number
  leap: number
  lift: number
  kick: number
  pitch: number
  flip: number
  headTilt: number
  tongue: number
  wag: number
  carrot: boolean
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const lerpPoint = (a: Point, b: Point, k: number) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) })
const lerpAngles = (a: Angles, b: Angles, k: number) => ({ upper: lerp(a.upper, b.upper, k), lower: lerp(a.lower, b.lower, k) })
const easeInOut = (v: number) => {
  const x = clamp01(v)
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2
}
const easeOut = (v: number) => 1 - (1 - clamp01(v)) ** 2
const easeIn = (v: number) => clamp01(v) ** 2
const rad = (deg: number) => (deg * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI
const window01 = (t: number, a: number, b: number) => easeInOut((t - a) / (b - a))

function rotateAbout(p: Point, degrees: number, origin: Point): Point {
  const a = rad(degrees)
  const dx = p.x - origin.x
  const dy = p.y - origin.y
  return { x: origin.x + dx * Math.cos(a) - dy * Math.sin(a), y: origin.y + dx * Math.sin(a) + dy * Math.cos(a) }
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function pickDogIndex(reduced: boolean) {
  if (reduced) return 0
  let last = -1
  try {
    last = Number(window.localStorage.getItem(LAST_DOG_KEY) ?? -1)
  } catch {}
  const options = DOGS.map((_, i) => i).filter((i) => i !== last)
  return options[Math.floor(Math.random() * options.length)]
}

function walkProfile(t: number, distance: number, speed: number) {
  const decel = Math.min(90, distance * 0.3)
  const cruise = (distance - decel) / speed
  const decelTime = (2 * decel) / speed
  const arrival = cruise + decelTime
  if (t <= cruise) return { travelled: speed * t, velocity: t > 0 ? 1 : 0, arrival }
  const tau = Math.min(t - cruise, decelTime)
  return {
    travelled: distance - decel + speed * tau - (speed * tau * tau) / (2 * decelTime),
    velocity: 1 - tau / decelTime,
    arrival,
  }
}

function legPoints(root: Point, upper: number, lower: number) {
  const knee = { x: root.x - LEG * Math.sin(upper), y: root.y + LEG * Math.cos(upper) }
  const foot = { x: knee.x - LEG * Math.sin(upper + lower), y: knee.y + LEG * Math.cos(upper + lower) }
  return { knee, foot }
}

const FRONT_CROUCH: Angles = { upper: rad(18), lower: rad(-40) }
const FRONT_LEAP: Angles = { upper: rad(60), lower: rad(-110) }
const FRONT_SIT: Angles = { upper: 0, lower: 0 }
const HIND_CROUCH: Angles = { upper: rad(45), lower: rad(-95) }
const HIND_LEAP: Angles = { upper: rad(-40), lower: rad(-15) }
const HIND_SIT: Angles = { upper: rad(75), lower: rad(-155) }
const HIND_LIFT: Angles = { upper: rad(-95), lower: rad(20) }

function frontAngles(phase: number, pose: Pose): Angles {
  const lift = Math.max(0, Math.cos(phase))
  let a: Angles = { upper: pose.stride * rad(24) * Math.sin(phase), lower: -pose.stride * rad(60) * lift }
  a = lerpAngles(a, FRONT_CROUCH, pose.crouch)
  a = lerpAngles(a, FRONT_LEAP, pose.leap)
  return lerpAngles(a, FRONT_SIT, pose.sit)
}

function hindAngles(phase: number, pose: Pose, near: boolean): Angles {
  const lift = Math.max(0, Math.cos(phase))
  let a: Angles = { upper: rad(10) + pose.stride * rad(22) * Math.sin(phase), lower: rad(-28) - pose.stride * rad(32) * lift }
  a = lerpAngles(a, HIND_CROUCH, pose.crouch)
  a = lerpAngles(a, HIND_LEAP, pose.leap)
  a = lerpAngles(a, HIND_SIT, pose.sit)
  if (near) a = lerpAngles(a, HIND_LIFT, pose.lift)
  return { upper: a.upper - pose.kick, lower: a.lower }
}

function Leg({ root, upper, lower, color, paw }: { root: Point; upper: number; lower: number; color: string; paw: string }) {
  const { knee, foot } = legPoints(root, upper, lower)
  return (
    <g>
      <path d={`M${root.x} ${root.y} L${knee.x} ${knee.y}`} stroke={color} strokeWidth="4.4" strokeLinecap="round" />
      <path d={`M${knee.x} ${knee.y} L${foot.x} ${foot.y}`} stroke={color} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx={foot.x - 0.9} cy={foot.y + 0.4} rx="2.3" ry="1.3" fill={paw} />
    </g>
  )
}

function DogHead({ breed, tongue, carrot }: { breed: Breed; tongue: number; carrot: boolean }) {
  return (
    <g>
      {!breed.floppyEars && (
        <>
          <path d="M-1 -3.5 L1.2 -13 L5.2 -3 Z" fill={breed.ear} />
          <path d="M0.6 -5 L1.6 -10.5 L3.6 -4.6 Z" fill="#b07f6a" opacity="0.55" />
        </>
      )}
      <ellipse cx="0" cy="0" rx="6.4" ry="5.4" fill={breed.head} />
      {breed.cap && <ellipse cx="1.4" cy="-2.6" rx="5.2" ry="2.9" fill={breed.cap} />}
      <path d="M-3 -2.6 L-13.6 0.2 Q-14.8 2.6 -12.6 3.8 L-2 5 Z" fill={breed.muzzle} />
      {breed.points && (
        <>
          <ellipse cx="-8.5" cy="3" rx="3.6" ry="1.5" fill={breed.points} />
          <circle cx="-3.6" cy="-3.4" r="0.9" fill={breed.points} />
        </>
      )}
      {!carrot && (
        <path
          d={`M-10.6 3.9 h3 v${1 + 3.6 * tongue} a1.5 1.5 0 0 1 -3 0 Z`}
          fill="#e8788a"
          stroke="#c45468"
          strokeWidth="0.3"
        />
      )}
      <path d="M-12.8 3.4 Q-9 5 -4.6 4.4" stroke="#1a1a1a" strokeWidth="0.6" fill="none" strokeLinecap="round" />
      {carrot && (
        <g>
          <path d="M-4.5 3 L-19.5 4.9 L-4.5 6.3 Z" fill="#f76707" />
          <circle cx="-4.5" cy="4.65" r="1.65" fill="#d9480f" />
          <path d="M-9 3.6 L-8.8 5.7 M-13 4.1 L-12.9 5.4" stroke="#c2410c" strokeWidth="0.4" />
        </g>
      )}
      <circle cx="-13.7" cy="0.9" r="1.6" fill="#141414" />
      <circle cx="-4.2" cy="-1.5" r="1" fill="#1a1410" />
      <circle cx="-4.5" cy="-1.85" r="0.3" fill="#ffffff" />
      {breed.floppyEars && <path d="M-0.5 -4.2 Q4.8 -5.4 5.2 -0.4 Q4.6 4.2 1.8 3.2 Q0.2 0.2 -0.5 -4.2 Z" fill={breed.ear} />}
    </g>
  )
}

function DogFront({ breed, pose }: { breed: Breed; pose: Pose }) {
  const step = Math.sin(pose.gait) * pose.stride
  const headX = 40 + 2.5 * Math.sin(pose.gait * 0.5) * pose.stride
  const paw = breed.points ?? breed.legs
  return (
    <g>
      <g transform={`rotate(${pose.wag * 0.8} 40 22)`}>
        <path d="M40 22 Q47 16 49 8" stroke={breed.tail} strokeWidth={breed.bushyTail ? 4 : 2} strokeLinecap="round" fill="none" />
      </g>
      <ellipse cx="40" cy="24" rx="11" ry="8" fill={breed.shade} />
      {breed.saddle && <ellipse cx="40" cy="20.5" rx="9.5" ry="4.5" fill={breed.saddle} />}
      <path d={`M33.5 29 L33 ${46 - step * 1.2}`} stroke={breed.shade} strokeWidth="4" strokeLinecap="round" />
      <path d={`M46.5 29 L47 ${46 + step * 1.2}`} stroke={breed.shade} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="40" cy="28" rx="8.5" ry="9" fill={breed.chest ?? breed.body} />
      <path d={`M36.5 32 L36.5 ${46.5 + step * 1.5}`} stroke={breed.legs} strokeWidth="4.4" strokeLinecap="round" />
      <path d={`M43.5 32 L43.5 ${46.5 - step * 1.5}`} stroke={breed.legs} strokeWidth="4.4" strokeLinecap="round" />
      <ellipse cx="36.3" cy={47.4 + step * 1.5} rx="2.4" ry="1.3" fill={paw} />
      <ellipse cx="43.7" cy={47.4 - step * 1.5} rx="2.4" ry="1.3" fill={paw} />

      <g transform={`translate(${headX} 13) rotate(${pose.headTilt * 0.6})`}>
        {breed.floppyEars ? (
          <>
            <path d="M-5.5 -3.5 Q-10 -2 -8.6 4.6 Q-6.6 5.6 -5 1.5 Z" fill={breed.ear} />
            <path d="M5.5 -3.5 Q10 -2 8.6 4.6 Q6.6 5.6 5 1.5 Z" fill={breed.ear} />
          </>
        ) : (
          <>
            <path d="M-6.4 -2 L-6.8 -12.5 L-1.6 -4.8 Z" fill={breed.ear} />
            <path d="M6.4 -2 L6.8 -12.5 L1.6 -4.8 Z" fill={breed.ear} />
            <path d="M-5.6 -3.4 L-5.9 -9.6 L-3 -5 Z" fill="#b07f6a" opacity="0.55" />
            <path d="M5.6 -3.4 L5.9 -9.6 L3 -5 Z" fill="#b07f6a" opacity="0.55" />
          </>
        )}
        <ellipse cx="0" cy="0" rx="6.6" ry="6" fill={breed.head} />
        {breed.cap && <path d="M-6.2 -1.4 Q0 -8.5 6.2 -1.4 Q3 -3 0 1.5 Q-3 -3 -6.2 -1.4 Z" fill={breed.cap} />}
        <ellipse cx="0" cy="4" rx="3.6" ry="3.4" fill={breed.muzzle} />
        {breed.points && (
          <>
            <ellipse cx="0" cy="5.2" rx="3" ry="1.8" fill={breed.points} />
            <circle cx="-2.8" cy="-3.2" r="0.8" fill={breed.points} />
            <circle cx="2.8" cy="-3.2" r="0.8" fill={breed.points} />
          </>
        )}
        <circle cx="-2.6" cy="-1.3" r="1" fill="#1a1410" />
        <circle cx="2.6" cy="-1.3" r="1" fill="#1a1410" />
        <circle cx="-2.85" cy="-1.6" r="0.3" fill="#ffffff" />
        <circle cx="2.35" cy="-1.6" r="0.3" fill="#ffffff" />
        <ellipse cx="0" cy="2.6" rx="1.6" ry="1.1" fill="#141414" />
        {pose.carrot ? (
          <g>
            <path d="M-1 5.6 L9 6.6 L-1 7.6 Z" fill="#f76707" />
            <circle cx="-1.2" cy="6.6" r="1.7" fill="#d9480f" />
          </g>
        ) : (
          <path d={`M-1.4 6 h2.8 v${0.6 + 3 * pose.tongue} a1.4 1.4 0 0 1 -2.8 0 Z`} fill="#e8788a" stroke="#c45468" strokeWidth="0.3" />
        )}
      </g>
    </g>
  )
}

function DogFigure({ breed, pose }: { breed: Breed; pose: Pose }) {
  const facing = Math.abs(pose.flip)
  const sideScale = (pose.flip < 0 ? -1 : 1) * (0.35 + 0.65 * facing)
  const sideOpacity = clamp01((facing - 0.15) / 0.3)
  const frontOpacity = clamp01(1 - (facing - 0.15) / 0.5)
  const frontScale = 0.8 + 0.2 * (1 - facing)

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="h-full w-full overflow-visible" aria-hidden="true">
      {frontOpacity > 0 && (
        <g opacity={frontOpacity} transform={`translate(40 ${GROUND}) scale(${frontScale} 1) translate(-40 ${-GROUND})`}>
          <DogFront breed={breed} pose={pose} />
        </g>
      )}
      {sideOpacity > 0 && (
        <g opacity={sideOpacity}>
          <DogSide breed={breed} pose={pose} flip={sideScale} />
        </g>
      )}
    </svg>
  )
}

function DogSide({ breed, pose, flip }: { breed: Breed; pose: Pose; flip: number }) {
  const { gait, bob, sit, crouch } = pose
  let shoulder: Point = { x: 26, y: 24 + bob }
  let hip: Point = { x: 54, y: 25 + bob }
  shoulder = lerpPoint(lerpPoint(shoulder, { x: 26, y: 27.5 }, crouch), { x: 30, y: 24 }, sit)
  hip = lerpPoint(lerpPoint(hip, { x: 54, y: 31 }, crouch), { x: 50, y: 42 }, sit)

  const angle = deg(Math.atan2(hip.y - shoulder.y, hip.x - shoulder.x))
  const mid = lerpPoint(shoulder, hip, 0.5)
  const length = Math.hypot(hip.x - shoulder.x, hip.y - shoulder.y)
  const headBase = lerpPoint({ x: shoulder.x - 7, y: shoulder.y - 11 - bob * 0.5 }, { x: shoulder.x - 5, y: shoulder.y - 14 }, sit)
  const headRotate = pose.stride * 2.5 * Math.sin(gait * 2) - 4 * sit + pose.headTilt
  const tailBase = { x: hip.x + 6 - 2 * sit, y: hip.y - 3 + 4 * sit }

  const nearFront = frontAngles(gait, pose)
  const farFront = frontAngles(gait + Math.PI, pose)
  const nearHind = hindAngles(gait + Math.PI, pose, true)
  const farHind = hindAngles(gait, pose, false)
  const paw = breed.points ?? breed.legs

  return (
    <g>
      <g transform={`translate(40 0) scale(${flip} 1) translate(-40 0)`}>
        <g transform={`rotate(${pose.pitch} ${HIP_VB.x} ${HIP_VB.y})`}>
          <g transform={`rotate(${pose.wag} ${tailBase.x} ${tailBase.y})`}>
            {breed.bushyTail ? (
              <path
                d={`M${tailBase.x} ${tailBase.y} Q${tailBase.x + 8} ${tailBase.y + 2 - 4 * sit} ${tailBase.x + 11 - sit} ${tailBase.y + 13 - 9 * sit}`}
                stroke={breed.tail}
                strokeWidth="4.2"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <path
                d={`M${tailBase.x} ${tailBase.y} Q${tailBase.x + 7} ${tailBase.y + 1} ${tailBase.x + 12} ${tailBase.y - 3 + 7 * sit}`}
                stroke={breed.tail}
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </g>

          <Leg root={{ x: shoulder.x + 1, y: shoulder.y + 2 }} {...farFront} color={breed.shade} paw={breed.shade} />
          <Leg root={{ x: hip.x - 1, y: hip.y + 1 }} {...farHind} color={breed.shade} paw={breed.shade} />

          <path
            d={`M${shoulder.x - 1} ${shoulder.y - 2} L${headBase.x} ${headBase.y}`}
            stroke={breed.body}
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <g transform={`rotate(${angle} ${mid.x} ${mid.y})`}>
            <ellipse cx={mid.x} cy={mid.y} rx={length / 2 + 6} ry={breed.floppyEars ? 7 : 8} fill={breed.body} />
            {breed.saddle && <ellipse cx={mid.x + 3} cy={mid.y - 3.2} rx={length / 2 + 1} ry="5" fill={breed.saddle} />}
          </g>
          <circle cx={shoulder.x} cy={shoulder.y + 1.5} r={breed.floppyEars ? 7.5 : 8.2} fill={breed.chest ?? breed.body} />
          {breed.saddle && (
            <ellipse cx={shoulder.x + 3} cy={shoulder.y - 3} rx="5" ry="3.5" fill={breed.saddle} opacity={1 - clamp01(sit * 2)} />
          )}
          <ellipse cx={hip.x} cy={hip.y} rx={lerp(6.8, 8.6, sit)} ry={lerp(6.8, 7.4, sit)} fill={breed.body} />
          {breed.saddle && sit < 0.5 && <ellipse cx={hip.x - 1} cy={hip.y - 3.4} rx="5.4" ry="3" fill={breed.saddle} />}

          <Leg root={{ x: shoulder.x - 1, y: shoulder.y + 3 }} {...nearFront} color={breed.legs} paw={paw} />
          <Leg root={{ x: hip.x - 2, y: hip.y + 1 }} {...nearHind} color={breed.legs} paw={paw} />
          {sit > 0.4 && (
            <ellipse cx={hip.x - 1} cy={hip.y - 1} rx="7.2" ry="6.4" fill={breed.body} opacity={clamp01((sit - 0.4) * 2.5)} />
          )}

          <g transform={`translate(${headBase.x} ${headBase.y}) rotate(${headRotate})`}>
            <DogHead breed={breed} tongue={pose.tongue} carrot={pose.carrot} />
          </g>
        </g>
      </g>
    </g>
  )
}

function useClock(running: boolean) {
  const [time, setTime] = useState(0)
  useEffect(() => {
    if (!running) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      setTime((now - start) / 1000)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running])
  return time
}

function sitLeft(g: SceneGeometry) {
  return g.snowmanLeft - 64 * g.dogScale
}

function applyTurn(pose: Pose, elapsed: number) {
  const u = clamp01(elapsed / TURN_S)
  if (u <= 0) return
  pose.flip = Math.cos(Math.PI * easeInOut(u))
  pose.gait += u * Math.PI * 2
  pose.stride = Math.max(pose.stride, 0.55 * Math.sin(Math.PI * u))
  pose.headTilt += 8 * Math.sin(Math.PI * u)
}

function planStops(action: Action, g: SceneGeometry, baseBottom: number) {
  const k = g.dogScale
  if (action === "sit") return { stop: sitLeft(g), peak: null }
  if (action === "pee") return { stop: g.snowmanLeft - 62 * k, peak: null }
  const mouth = rotateAbout(MOUTH_VB, JUMP_PITCH, HIP_VB)
  const peakLeft = g.nose.x - mouth.x * k
  const peakBottom = g.nose.y - (VIEW_H - mouth.y) * k
  return {
    stop: peakLeft + 14 * k,
    peak: { left: peakLeft, land: peakLeft + 10 * k, height: Math.max(12, peakBottom - baseBottom) },
  }
}

type Props = {
  geometry: SceneGeometry
  active: boolean
  onStealNose: () => boolean
  onAttention: (attending: boolean) => void
}

export function WinterDog({ geometry, active, onStealNose, onAttention }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [reduced] = useState(prefersReducedMotion)
  const [breedIndex] = useState(() => pickDogIndex(reduced))
  const [hasCarrot, setHasCarrot] = useState(false)
  const breed = DOGS[breedIndex]
  const clock = useClock(active && !reduced)
  const t = reduced ? 1000 : clock - ENTER_DELAY_S

  useEffect(() => {
    try {
      window.localStorage.setItem(LAST_DOG_KEY, String(breedIndex))
    } catch {}
  }, [breedIndex])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const k = geometry.dogScale
  const boxW = VIEW_W * k
  const boxH = VIEW_H * k
  const baseBottom = geometry.groundY - (VIEW_H - GROUND) * k
  const plan = planStops(breed.action, geometry, baseBottom)
  const start = size.w + 30
  const walk = walkProfile(Math.max(0, t), start - plan.stop, breed.speed)
  const tau = t - walk.arrival
  const moving = walk.velocity > 0.02 && t > 0

  let x = start - walk.travelled
  let bottom = baseBottom
  let jumpLift = 0
  const pose: Pose = {
    gait: ((walk.travelled / (STRIDE_VB * k)) % 1) * Math.PI * 2,
    stride: clamp01(walk.velocity * 1.4),
    bob: 0,
    sit: 0,
    crouch: 0,
    leap: 0,
    lift: 0,
    kick: 0,
    pitch: 0,
    flip: 1,
    headTilt: 0,
    tongue: breed.tongue(t, moving, 0),
    wag: breed.wag(t, moving),
    carrot: false,
  }
  pose.bob = breed.bob * Math.sin(pose.gait * 2) * pose.stride
  pose.tongue = breed.tongue(t, moving, pose.gait)
  pose.pitch = 1.2 * Math.sin(pose.gait * 2 + 0.6) * pose.stride

  let peeStream = 0
  let peeSpot = 0
  let stealNow = false

  const sitX = sitLeft(geometry)
  const landX = plan.peak?.land ?? sitX
  const tauAfterLanding = tau - STEAL_LANDED_S
  const secondWalk = walkProfile(Math.max(0, tauAfterLanding), Math.max(1, landX - sitX), breed.speed)
  const actionEnd =
    breed.action === "sit" ? TURN_S + 1.2 : breed.action === "pee" ? 7.4 : STEAL_LANDED_S + secondWalk.arrival + TURN_S + 1

  if (tau >= 0) {
    if (breed.action === "sit") {
      applyTurn(pose, tau - 0.1)
      pose.sit = window01(tau, 0.1 + TURN_S, 0.1 + TURN_S + 0.6)
      pose.headTilt += 6 * Math.sin(tau * 0.9) * clamp01(tau - TURN_S - 1.5)
    }

    if (breed.action === "steal" && plan.peak) {
      const { left, land, height } = plan.peak
      const crouchIn = window01(tau, 0.15, 0.45)
      const u = clamp01((tau - 0.45) / 0.8)
      const airborne = tau >= 0.45 && tau < 1.25
      const absorb = Math.sin(Math.PI * clamp01((tau - 1.25) / 0.45))
      pose.crouch = tau < 0.45 ? crouchIn : airborne ? 0 : 0.6 * absorb
      if (airborne) {
        x = u < 0.5 ? lerp(plan.stop, left, easeOut(u / 0.5)) : lerp(left, land, easeIn((u - 0.5) / 0.5))
        jumpLift = height * (1 - (2 * u - 1) ** 2)
        bottom = baseBottom + jumpLift
        pose.leap = clamp01(u * 4) * (1 - clamp01((u - 0.8) / 0.2))
        pose.pitch = u < 0.5 ? lerp(0, JUMP_PITCH, easeOut(u / 0.5)) : lerp(JUMP_PITCH, -12, (u - 0.5) / 0.5)
      } else if (tau >= 1.25) {
        x = land
        pose.pitch = lerp(-12, 0, clamp01((tau - 1.25) / 0.25))
      }
      stealNow = u >= 0.5
      pose.carrot = hasCarrot

      if (tauAfterLanding > 0) {
        const travelled = walk.travelled + secondWalk.travelled
        x = landX - secondWalk.travelled
        pose.stride = clamp01(secondWalk.velocity * 1.4)
        pose.gait = ((travelled / (STRIDE_VB * k)) % 1) * Math.PI * 2
        pose.bob = breed.bob * Math.sin(pose.gait * 2) * pose.stride
        pose.pitch = 1.2 * Math.sin(pose.gait * 2 + 0.6) * pose.stride
        const tauSettled = tauAfterLanding - secondWalk.arrival
        applyTurn(pose, tauSettled)
        pose.sit = window01(tauSettled, TURN_S, TURN_S + 0.6)
        pose.headTilt += hasCarrot ? 5 * Math.sin(tau * 3) * clamp01(tauSettled - TURN_S - 0.6) : 0
      }
    }

    if (breed.action === "pee") {
      pose.lift = window01(tau, 0.35, 0.75) * (1 - window01(tau, 3.4, 3.8))
      pose.pitch = -4 * pose.lift
      peeStream = clamp01((tau - 0.85) / 0.2) * (1 - clamp01((tau - 3.2) / 0.25))
      peeSpot = easeOut((tau - 0.95) / 2)
      const kicking = tau >= 4 && tau < 5
      pose.kick = kicking ? rad(40) * Math.max(0, Math.sin((tau - 4) * 18)) : 0
      applyTurn(pose, tau - 5.4)
      pose.sit = window01(tau, 5.4 + TURN_S, 5.4 + TURN_S + 0.6)
    }
  }

  const attending = active && t > walk.arrival - 2 && t < walk.arrival + actionEnd + 3

  useEffect(() => {
    onAttention(attending)
  }, [attending, onAttention])

  useEffect(() => {
    if (stealNow && breed.action === "steal") setHasCarrot(onStealNose())
  }, [stealNow, breed.action, onStealNose])

  const toSvgY = (yUp: number) => size.h - yUp
  const shadowX = x + 40 * k
  const peeOrigin = { x: x + (40 + 10 * pose.flip) * k, y: bottom + (VIEW_H - 34) * k }
  const peeControl = {
    x: lerp(peeOrigin.x, geometry.peeTarget.x, 0.5),
    y: Math.max(peeOrigin.y, geometry.peeTarget.y) + 10,
  }

  return (
    <div ref={ref} aria-hidden="true" data-dog={breed.id} className="pointer-events-none absolute inset-0">
      {size.w > 0 && (
        <>
          <svg className="absolute inset-0 h-full w-full" width={size.w} height={size.h}>
            <ellipse
              cx={shadowX}
              cy={toSvgY(geometry.groundY)}
              rx={lerp(24, 16, pose.sit) * k * (1 - jumpLift / 140)}
              ry={1.6 * k}
              fill="#9fb4c9"
              opacity={0.35 * (1 - jumpLift / 120)}
            />
            {peeSpot > 0 && (
              <>
                <ellipse
                  cx={geometry.peeTarget.x + 2}
                  cy={toSvgY(geometry.peeTarget.y)}
                  rx={11 * peeSpot}
                  ry={2.6 * peeSpot}
                  fill="#e3c34a"
                  opacity="0.55"
                />
                <ellipse
                  cx={geometry.peeTarget.x}
                  cy={toSvgY(geometry.peeTarget.y) - 0.4}
                  rx={6 * peeSpot}
                  ry={1.3 * peeSpot}
                  fill="#f0d76e"
                  opacity="0.7"
                />
              </>
            )}
          </svg>

          <div
            className="absolute bottom-0 left-0"
            style={{ width: boxW, height: boxH, transform: `translate(${x}px, ${-bottom}px)` }}
          >
            <DogFigure breed={breed} pose={pose} />
          </div>

          {peeStream > 0 && (
            <svg className="absolute inset-0 h-full w-full" width={size.w} height={size.h}>
              <path
                d={`M${peeOrigin.x} ${toSvgY(peeOrigin.y)} Q${peeControl.x} ${toSvgY(peeControl.y)} ${geometry.peeTarget.x} ${toSvgY(geometry.peeTarget.y)}`}
                stroke="#e6c229"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeDasharray="5 2"
                strokeDashoffset={-t * 60}
                fill="none"
                opacity={0.85 * peeStream}
              />
            </svg>
          )}
        </>
      )}
    </div>
  )
}
