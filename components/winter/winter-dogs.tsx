"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

type Breed = {
  name: string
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
}

const DOGS: Breed[] = [
  {
    name: "Dobermann",
    body: "#6a3526",
    shade: "#4a2419",
    head: "#6a3526",
    muzzle: "#6a3526",
    ear: "#53291d",
    legs: "#6a3526",
    points: "#a5603a",
    tail: "#5c2e21",
    floppyEars: true,
  },
  {
    name: "Schäferhund schwarz",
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
  },
  {
    name: "Schäferhund grau",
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
  },
]

const VIEW_W = 80
const VIEW_H = 50
const GROUND = 48
const LEG = 11
const SPEED_PX = 70
const STRIDE_PX = 30
const SIT_DURATION_S = 0.7

type Point = { x: number; y: number }

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
const lerpPoint = (a: Point, b: Point, k: number) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) })
const easeInOut = (v: number) => {
  const x = clamp01(v)
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2
}
const rad = (deg: number) => (deg * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

function legPoints(root: Point, upper: number, lower: number) {
  const knee = { x: root.x - LEG * Math.sin(upper), y: root.y + LEG * Math.cos(upper) }
  const foot = { x: knee.x - LEG * Math.sin(upper + lower), y: knee.y + LEG * Math.cos(upper + lower) }
  return { knee, foot }
}

function frontLegAngles(phase: number, sit: number) {
  const lift = Math.max(0, Math.cos(phase))
  return { upper: lerp(rad(22) * Math.sin(phase), 0, sit), lower: lerp(-rad(55) * lift, 0, sit) }
}

function hindLegAngles(phase: number, sit: number) {
  const lift = Math.max(0, Math.cos(phase))
  return {
    upper: lerp(rad(10) + rad(20) * Math.sin(phase), rad(75), sit),
    lower: lerp(-rad(28) - rad(30) * lift, -rad(155), sit),
  }
}

function Leg({ root, upper, lower, color, paw }: { root: Point; upper: number; lower: number; color: string; paw: string }) {
  const { knee, foot } = legPoints(root, upper, lower)
  return (
    <g>
      <path d={`M${root.x} ${root.y} L${knee.x} ${knee.y}`} stroke={color} strokeWidth="4.4" strokeLinecap="round" />
      <path d={`M${knee.x} ${knee.y} L${foot.x} ${foot.y}`} stroke={color} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx={foot.x - 0.9} cy={Math.min(foot.y + 0.4, GROUND - 1)} rx="2.3" ry="1.3" fill={paw} />
    </g>
  )
}

function DogHead({ breed, tongue }: { breed: Breed; tongue: number }) {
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
      <path
        d={`M-10.6 3.9 h3 v${1 + 3.6 * tongue} a1.5 1.5 0 0 1 -3 0 Z`}
        fill="#e8788a"
        stroke="#c45468"
        strokeWidth="0.3"
      />
      <path d="M-12.8 3.4 Q-9 5 -4.6 4.4" stroke="#1a1a1a" strokeWidth="0.6" fill="none" strokeLinecap="round" />
      <circle cx="-13.7" cy="0.9" r="1.6" fill="#141414" />
      <circle cx="-4.2" cy="-1.5" r="1" fill="#1a1410" />
      <circle cx="-4.5" cy="-1.85" r="0.3" fill="#ffffff" />
      {breed.floppyEars && <path d="M-0.5 -4.2 Q4.8 -5.4 5.2 -0.4 Q4.6 4.2 1.8 3.2 Q0.2 0.2 -0.5 -4.2 Z" fill={breed.ear} />}
    </g>
  )
}

function Dog({ breed, phase, sit, time, moving }: { breed: Breed; phase: number; sit: number; time: number; moving: boolean }) {
  const bob = moving ? 0.7 * Math.sin(phase * 2) : 0
  const shoulder = lerpPoint({ x: 26, y: 24 + bob }, { x: 30, y: 24 }, sit)
  const hip = lerpPoint({ x: 54, y: 25 + bob }, { x: 50, y: 42 }, sit)
  const angle = deg(Math.atan2(hip.y - shoulder.y, hip.x - shoulder.x))
  const mid = lerpPoint(shoulder, hip, 0.5)
  const length = Math.hypot(hip.x - shoulder.x, hip.y - shoulder.y)
  const headBase = lerpPoint({ x: shoulder.x - 7, y: shoulder.y - 11 + bob * 0.6 }, { x: shoulder.x - 5, y: shoulder.y - 14 }, sit)
  const tongue = moving ? (Math.sin(time * 6) + 1) / 2 : 0.55 + 0.25 * Math.sin(time * 11)
  const wag = (moving ? 22 : 30) * Math.sin(time * (moving ? 13 : 17))
  const tailBase = { x: hip.x + 6 - 2 * sit, y: hip.y - 3 + 4 * sit }

  const nearFront = frontLegAngles(phase + Math.PI / 2, sit)
  const farFront = frontLegAngles(phase + (3 * Math.PI) / 2, sit)
  const nearHind = hindLegAngles(phase, sit)
  const farHind = hindLegAngles(phase + Math.PI, sit)
  const paw = breed.points ?? breed.legs

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="h-full w-full overflow-visible" aria-hidden="true">
      <ellipse cx={lerp(40, 40, sit)} cy={GROUND} rx={lerp(24, 16, sit)} ry="1.6" fill="#9fb4c9" opacity="0.35" />

      <g transform={`rotate(${wag} ${tailBase.x} ${tailBase.y})`}>
        {breed.bushyTail ? (
          <path
            d={`M${tailBase.x} ${tailBase.y} Q${tailBase.x + 8} ${tailBase.y + 2 - 4 * sit} ${tailBase.x + 11 - 1 * sit} ${tailBase.y + 13 - 9 * sit}`}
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
      {sit > 0.4 && <ellipse cx={hip.x - 1} cy={hip.y - 1} rx="7.2" ry="6.4" fill={breed.body} opacity={clamp01((sit - 0.4) * 2.5)} />}

      <g transform={`translate(${headBase.x} ${headBase.y}) rotate(${moving ? 2 * Math.sin(phase * 2) : -4 * sit})`}>
        <DogHead breed={breed} tongue={tongue} />
      </g>
    </svg>
  )
}

function useClock(reduced: boolean) {
  const [time, setTime] = useState(0)
  useEffect(() => {
    if (reduced) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      setTime((now - start) / 1000)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced])
  return reduced ? 1000 : time
}

export function WinterDogs({ className, compact = false }: { className?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  )
  const time = useClock(reduced)
  const dogWidth = compact ? 56 : 64
  const gap = compact ? 2 : 6

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const rowWidth = DOGS.length * dogWidth + (DOGS.length - 1) * gap
  const rowStart = compact ? Math.max(0, (width - rowWidth) / 2) : 0

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none relative overflow-hidden", compact ? "h-11" : "h-12", className)}
    >
      {width > 0 &&
        DOGS.map((breed, i) => {
          const target = rowStart + i * (dogWidth + gap)
          const start = width + 20 + i * (dogWidth + 34)
          const startTime = i * 0.35
          const travelled = Math.max(0, (time - startTime) * SPEED_PX)
          const x = Math.max(target, start - travelled)
          const arrivedAt = startTime + (start - target) / SPEED_PX
          const sit = easeInOut((time - arrivedAt) / SIT_DURATION_S)
          const moving = x > target
          const phase = ((start - x) / STRIDE_PX) * Math.PI * 2

          return (
            <div
              key={breed.name}
              className="absolute bottom-0 left-0"
              style={{ width: dogWidth, height: (dogWidth * VIEW_H) / VIEW_W, transform: `translateX(${x}px)` }}
            >
              <Dog breed={breed} phase={phase} sit={sit} time={time} moving={moving} />
            </div>
          )
        })}
    </div>
  )
}
