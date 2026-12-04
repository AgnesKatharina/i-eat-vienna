"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { cn } from "@/lib/utils"

type DogLook = {
  name: string
  coat: string
  shade: string
  saddle?: string
  cap?: string
  points: string
  muzzle: string
  ears: "erect" | "floppy"
  tail: "bushy" | "thin"
}

const DOGS: DogLook[] = [
  {
    name: "Dobermann",
    coat: "#6a3322",
    shade: "#4a2116",
    points: "#7d3f28",
    muzzle: "#7d3f28",
    ears: "floppy",
    tail: "thin",
  },
  {
    name: "Grauer Schäferhund",
    coat: "#8c8984",
    shade: "#5f5c58",
    saddle: "#3b3b3b",
    cap: "#3b3b3b",
    points: "#bdb5a6",
    muzzle: "#262626",
    ears: "erect",
    tail: "bushy",
  },
  {
    name: "Schwarz-weißer Schäferhund",
    coat: "#e7dcc5",
    shade: "#c4b89f",
    saddle: "#1e1e1e",
    cap: "#1e1e1e",
    points: "#e7dcc5",
    muzzle: "#e7dcc5",
    ears: "erect",
    tail: "bushy",
  },
]

const FRONT_LEG = (x: number) => `M${x} 42 L${x - 1} 60 L${x} 70.5 L${x - 3.5} 72`
const HIND_LEG = (x: number) => `M${x} 40 L${x + 5} 55 L${x + 1.5} 63 L${x + 1} 70.5 L${x - 2.5} 72`

function Leg({ d, color, phase }: { d: string; color: string; phase: 0 | 1 }) {
  return (
    <path
      d={d}
      className="dog-leg"
      style={{ animationDelay: phase ? "-0.28s" : "0s" }}
      stroke={color}
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  )
}

function DogFigure({ look }: { look: DogLook }) {
  const legNear = look.points
  const legFar = look.shade

  return (
    <svg viewBox="0 -4 120 80" className="h-full w-full overflow-visible" aria-hidden="true">
      <ellipse cx="62" cy="73" rx="36" ry="2.6" fill="#1e293b" opacity="0.12" />

      <Leg d={FRONT_LEG(45)} color={legFar} phase={1} />
      <Leg d={HIND_LEG(84)} color={legFar} phase={0} />

      <g className="dog-tail" style={{ transformOrigin: "93px 32px" }}>
        {look.tail === "bushy" ? (
          <path
            d="M92 30 C101 31 108 38 110 48 C111 55 107 58 104 53 C102 45 98 39 91 36 Z"
            fill={look.saddle ?? look.coat}
          />
        ) : (
          <path d="M93 31 C101 29 107 31 113 37" stroke={look.coat} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        )}
        {look.tail === "bushy" && (
          <path d="M104 50 C106 54 108 54 109 50" stroke={look.points} strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.7" />
        )}
      </g>

      <g className="dog-bob">
        <path
          d="M32 34 C36 25 52 24 66 25 C78 26 88 25 94 30 C99 34 98 43 92 46 C86 49 78 48 72 47 C62 47 52 48 44 48 C36 48 31 42 32 34 Z"
          fill={look.coat}
        />
        <path d="M42 46 C56 49 74 48 90 45 C86 49 76 49 70 48 C60 48 50 49 42 46 Z" fill={look.shade} opacity="0.7" />
        {look.saddle && (
          <path d="M42 28 C56 22 80 23 94 30 C97 35 96 39 91 41 C78 37 60 37 45 36 C42 34 41 31 42 28 Z" fill={look.saddle} />
        )}

        <path d="M34 38 C28 32 24 24 25 16 L36 14 C38 21 40 27 45 31 Z" fill={look.saddle ? look.coat : look.coat} />
        {look.saddle && <path d="M36 14 C38 21 41 27 45 31 L42 28 C40 24 38 19 37 14 Z" fill={look.saddle} />}

        <ellipse cx="29" cy="14" rx="8.5" ry="7" fill={look.coat} />
        {look.cap && <path d="M22 11 C23 6 31 4.5 37 9 C36 13 32 13 27 12.5 C25 12.3 23 12 22 11 Z" fill={look.cap} />}

        <path d="M24 11 C18 11 12 13.5 8 15.5 C5.5 16.8 6 20 9 20.8 C14 22 20 21 26 19.5 Z" fill={look.muzzle} />
        <path d="M10 20.8 C14 22 19 21.4 23 20" stroke="#1a1a1a" strokeWidth="0.8" strokeLinecap="round" fill="none" opacity="0.6" />

        <g className="dog-tongue">
          <path d="M12.5 20.6 C12.2 24.5 13.4 27 15.4 27 C17.4 27 18.2 24.8 17.8 20.8 Z" fill="#e8738d" />
          <path d="M15.1 21.5 L15.2 25" stroke="#c4506d" strokeWidth="0.6" strokeLinecap="round" />
        </g>

        <ellipse cx="7.6" cy="16.4" rx="2.2" ry="1.7" fill="#141414" />
        <circle cx="7" cy="15.8" r="0.5" fill="#ffffff" opacity="0.6" />

        <circle cx="21.5" cy="11.8" r="1.25" fill="#141414" />
        <circle cx="21.1" cy="11.4" r="0.4" fill="#ffffff" />

        {look.ears === "erect" ? (
          <>
            <path d="M30.5 9 L34.5 -2 L38 9.5 Z" fill={look.cap ?? look.shade} />
            <path d="M25.5 9 L27.5 -3 L33 8 Z" fill={look.cap ?? look.coat} />
            <path d="M27 7 L28 0.5 L31 7 Z" fill="#c98f86" opacity="0.55" />
          </>
        ) : (
          <path d="M29.5 7.5 C35 6.5 38.5 10.5 36.5 18 C33.5 17 31 13 29.5 7.5 Z" fill={look.shade} />
        )}
      </g>

      <Leg d={FRONT_LEG(39)} color={legNear} phase={0} />
      <Leg d={HIND_LEG(78)} color={legNear} phase={1} />
    </svg>
  )
}

function WalkingDog({ look, offset, delay, size }: { look: DogLook; offset: number; delay: number; size: string }) {
  const [arrived, setArrived] = useState(false)
  const style = { left: offset, animationDelay: `${delay}s` } as CSSProperties

  return (
    <div
      className={cn("dog-walk absolute bottom-0", size, arrived ? "dog-arrived" : "dog-walking")}
      style={style}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setArrived(true)
      }}
    >
      <DogFigure look={look} />
    </div>
  )
}

export function WinterDogs({ className, compact = false }: { className?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let timer: ReturnType<typeof setTimeout>
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timer = setTimeout(() => setStarted(true), 3500)
          observer.disconnect()
        }
      },
      { threshold: 0.3 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
    }
  }, [])

  const step = compact ? 60 : 76
  const size = compact ? "h-11 w-16" : "h-14 w-20"

  return (
    <div
      ref={ref}
      role="img"
      aria-label="Ein brauner Dobermann und zwei Schäferhunde laufen schwanzwedelnd zum Schneemann"
      className={cn("pointer-events-none relative overflow-hidden", compact ? "h-12" : "h-16", className)}
    >
      {started &&
        DOGS.map((look, i) => (
          <WalkingDog key={look.name} look={look} offset={8 + i * step} delay={i * 0.9} size={size} />
        ))}
    </div>
  )
}
