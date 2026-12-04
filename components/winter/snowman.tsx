"use client"

import { useEffect, useId, useRef, useState } from "react"
import { X } from "lucide-react"

const delay = (s: number) => ({ animationDelay: `${s}s` })

function SnowmanFigure() {
  const id = useId().replace(/:/g, "")
  const snow = `snow-${id}`
  const carrot = `carrot-${id}`
  const coal = `coal-${id}`
  const scarf = `scarf-${id}`

  return (
    <svg viewBox="0 0 140 190" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id={snow} cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f1f6fc" />
          <stop offset="85%" stopColor="#d6e3f1" />
          <stop offset="100%" stopColor="#b9cce2" />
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
      </defs>

      <ellipse cx="70" cy="181" rx="52" ry="7" fill="#c9d9ea" opacity="0.7" className="sm-pop" style={delay(0)} />

      <g className="sm-roll" style={delay(0.2)}>
        <circle cx="70" cy="150" r="32" fill={`url(#${snow})`} />
        <ellipse cx="70" cy="122" rx="18" ry="4" fill="#b9cce2" opacity="0.5" />
      </g>

      <g className="sm-drop" style={delay(1.1)}>
        <circle cx="70" cy="102" r="23" fill={`url(#${snow})`} />
        <ellipse cx="70" cy="82" rx="13" ry="3" fill="#b9cce2" opacity="0.5" />
      </g>

      <g className="sm-pop" style={delay(1.7)}>
        <path
          d="M48 98 L28 84 M36 89.5 L30 95 M32 86.8 L27 78"
          stroke="#6b4423"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <g className="sm-pop" style={delay(1.9)}>
        <g className="sm-wave" style={delay(5)}>
          <path
            d="M92 98 L114 76 M107 83 L115 86 M111 79 L110 70 M114 76 L120 72"
            stroke="#6b4423"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>

      {[93, 104, 115].map((cy, i) => (
        <circle key={cy} cx="70" cy={cy} r="2.6" fill={`url(#${coal})`} className="sm-pop" style={delay(2.2 + i * 0.12)} />
      ))}

      <g className="sm-drop" style={delay(2.6)}>
        <circle cx="70" cy="62" r="18" fill={`url(#${snow})`} />
        <circle cx="63" cy="58" r="2.3" fill={`url(#${coal})`} />
        <circle cx="77" cy="58" r="2.3" fill={`url(#${coal})`} />
        <circle cx="62.3" cy="57.2" r="0.7" fill="#ffffff" />
        <circle cx="76.3" cy="57.2" r="0.7" fill="#ffffff" />
      </g>

      <g className="sm-pop" style={delay(3.2)}>
        <path d="M70 62 L90 66 L70 67 Z" fill={`url(#${carrot})`} />
        <path d="M76 63.3 L77 66.1 M82 64.4 L82.6 66.4" stroke="#c2410c" strokeWidth="0.6" />
      </g>

      {[
        [61, 69.5],
        [64.5, 72],
        [68.5, 73.2],
        [72.5, 73],
        [76.5, 71],
      ].map(([cx, cy], i) => (
        <circle key={cx} cx={cx} cy={cy} r="1.4" fill={`url(#${coal})`} className="sm-pop" style={delay(3.5 + i * 0.08)} />
      ))}

      <g className="sm-pop" style={delay(4)}>
        <path d="M52 78 Q70 86 88 78 L88 84 Q70 92 52 84 Z" fill={`url(#${scarf})`} />
        <path d="M78 84 L84 106 L76 107 L72 86 Z" fill={`url(#${scarf})`} />
        <path d="M58 81 L58 86 M66 83 L66 88 M74 83 L74 88 M82 81 L82 86" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
        <path d="M77 103 L83 102" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />
      </g>

      <g className="sm-hat" style={delay(4.4)}>
        <ellipse cx="70" cy="46" rx="22" ry="4.5" fill="#212529" />
        <path d="M56 46 L57 22 Q70 19 83 22 L84 46 Z" fill="#2b2f33" />
        <rect x="56.5" y="38" width="27.3" height="5" fill="#c92a2a" />
        <path d="M60 24 L60.5 37" stroke="#495057" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

export function Snowman() {
  const [visible, setVisible] = useState(true)
  if (!visible) return null

  return (
    <div className="group fixed bottom-4 left-4 z-30 hidden h-48 w-36 md:block" role="img" aria-label="Schneemann, der winkt">
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="absolute -right-1 top-0 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-muted-foreground opacity-0 shadow transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
        aria-label="Schneemann ausblenden"
      >
        <X className="h-4 w-4" />
      </button>
      <SnowmanFigure />
    </div>
  )
}

export function InlineSnowman() {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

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
    <div ref={ref} className="relative mx-auto mt-12 h-48 w-36 md:hidden" role="img" aria-label="Schneemann, der winkt">
      {inView && <SnowmanFigure />}
    </div>
  )
}
