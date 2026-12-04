"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { X } from "lucide-react"
import { Snowfall } from "./snowfall"
import {
  SNOWMAN_BODY_LEFT_X,
  SNOWMAN_BODY_RIGHT_X,
  SNOWMAN_GROUND_Y,
  SNOWMAN_VIEW_H,
  SNOWMAN_VIEW_W,
  SnowmanStage,
  snowmanNoseGrabPoint,
  useSnowmanLifecycle,
} from "./snowman"
import { WinterDog, type SceneGeometry } from "./winter-dogs"

const SNOWMAN_LEFT = 80
const SNOWMAN_W = 144
const SNOWMAN_H = 192

function isWinterSeason() {
  const month = new Date().getMonth()
  return month === 11 || month === 0
}

const subscribe = () => () => {}

function useIsWinter() {
  return useSyncExternalStore(subscribe, isWinterSeason, () => false)
}

function snowmanToScene(vx: number, vy: number) {
  const scale = Math.min(SNOWMAN_W / SNOWMAN_VIEW_W, SNOWMAN_H / SNOWMAN_VIEW_H)
  const offsetX = (SNOWMAN_W - SNOWMAN_VIEW_W * scale) / 2
  const offsetY = (SNOWMAN_H - SNOWMAN_VIEW_H * scale) / 2
  return { x: SNOWMAN_LEFT + offsetX + vx * scale, y: SNOWMAN_H - (offsetY + vy * scale) }
}

function buildGeometry(dogScale: number): SceneGeometry {
  const nose = snowmanNoseGrabPoint()
  return {
    dogScale,
    groundY: snowmanToScene(0, SNOWMAN_GROUND_Y).y,
    snowmanLeft: snowmanToScene(SNOWMAN_BODY_LEFT_X, 0).x,
    snowmanRight: snowmanToScene(SNOWMAN_BODY_RIGHT_X, 0).x,
    nose: snowmanToScene(nose.x, nose.y),
    peeTarget: snowmanToScene(SNOWMAN_BODY_LEFT_X + 1, SNOWMAN_GROUND_Y - 1),
  }
}

function WinterScene({ variant }: { variant: "fixed" | "inline" }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const [inView, setInView] = useState(variant === "fixed")
  const active = visible && inView
  const lifecycle = useSnowmanLifecycle(active)
  const [stolenBuild, setStolenBuild] = useState<number | null>(null)
  const [attention, setAttention] = useState(false)
  const geometry = useMemo(() => buildGeometry(variant === "fixed" ? 1.625 : 1.3), [variant])
  const { phase, buildKey } = lifecycle

  const stealNose = useCallback(() => {
    if (phase !== "built") return false
    setStolenBuild(buildKey)
    return true
  }, [phase, buildKey])

  useEffect(() => {
    if (variant !== "inline") return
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
  }, [variant])

  if (!visible) return null

  return (
    <div
      ref={ref}
      className={
        variant === "fixed"
          ? "pointer-events-none fixed inset-x-0 bottom-4 z-30 hidden h-48 overflow-hidden md:block"
          : "pointer-events-none relative mt-12 h-48 w-full overflow-hidden md:hidden"
      }
    >
      <div className="group pointer-events-auto absolute bottom-0 left-20 h-48 w-36">
        {variant === "fixed" && (
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="absolute -right-1 top-0 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-muted-foreground opacity-0 shadow transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
            aria-label="Schneemann ausblenden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <SnowmanStage
          active={active}
          {...lifecycle}
          noseStolen={stolenBuild === buildKey}
          attention={attention && phase === "built"}
        />
      </div>
      <WinterDog geometry={geometry} active={active} onStealNose={stealNose} onAttention={setAttention} />
    </div>
  )
}

export function WinterDecorations() {
  const isWinter = useIsWinter()
  if (!isWinter) return null

  return (
    <>
      <Snowfall />
      <WinterScene variant="fixed" />
    </>
  )
}

export function MobileSnowman() {
  const isWinter = useIsWinter()
  if (!isWinter) return null
  return <WinterScene variant="inline" />
}
