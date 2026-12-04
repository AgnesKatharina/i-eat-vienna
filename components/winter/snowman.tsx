"use client"

import { useEffect, useRef, useState } from "react"
import { X } from "lucide-react"

const ball = "absolute left-1/2 -translate-x-1/2 rounded-full border border-sky-200 bg-gradient-to-br from-white to-sky-100 shadow-sm"

function SnowmanFigure() {
  return (
    <>
      <div className="absolute bottom-0 left-1/2 h-3 w-28 -translate-x-1/2 rounded-full bg-sky-100/80 snowman-pop" style={{ animationDelay: "0s" }} />

      <div className={`${ball} bottom-1 h-16 w-16 snowman-roll`} style={{ animationDelay: "0.2s" }} />

      <div className={`${ball} bottom-14 h-12 w-12 snowman-drop`} style={{ animationDelay: "1.1s" }}>
        <span className="absolute left-1/2 top-3 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-gray-800" />
        <span className="absolute left-1/2 top-6 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-gray-800" />
      </div>

      <div className={`${ball} bottom-[6.25rem] h-10 w-10 snowman-drop`} style={{ animationDelay: "1.8s" }}>
        <span className="absolute left-2.5 top-3.5 h-1.5 w-1.5 rounded-full bg-gray-800 snowman-pop" style={{ animationDelay: "2.5s" }} />
        <span className="absolute right-2.5 top-3.5 h-1.5 w-1.5 rounded-full bg-gray-800 snowman-pop" style={{ animationDelay: "2.6s" }} />
        <span
          className="absolute left-1/2 top-5 h-0 w-0 border-y-[3px] border-l-[12px] border-y-transparent border-l-orange-500 snowman-pop"
          style={{ animationDelay: "2.9s" }}
        />
      </div>

      <div
        className="absolute bottom-[5.9rem] left-1/2 h-2.5 w-12 -translate-x-1/2 rounded-full bg-red-600 snowman-pop"
        style={{ animationDelay: "3.3s" }}
      >
        <span className="absolute -bottom-4 right-2 h-5 w-2.5 rounded-b bg-red-600" />
      </div>

      <div className="absolute bottom-[8.4rem] left-1/2 -translate-x-1/2 snowman-hat" style={{ animationDelay: "3.8s" }}>
        <div className="mx-auto h-6 w-7 rounded-t-sm bg-gray-900" />
        <div className="h-1.5 w-11 rounded-full bg-gray-900" />
      </div>
    </>
  )
}

export function Snowman() {
  const [visible, setVisible] = useState(true)
  if (!visible) return null

  return (
    <div className="group fixed bottom-4 left-4 z-30 hidden h-44 w-28 md:block" role="img" aria-label="Schneemann">
      <button
        type="button"
        onClick={() => setVisible(false)}
        className="absolute -right-1 top-0 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-gray-500 opacity-0 shadow transition-opacity hover:text-gray-900 focus-visible:opacity-100 group-hover:opacity-100"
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
    <div ref={ref} className="relative mx-auto mt-12 h-44 w-28 md:hidden" role="img" aria-label="Schneemann">
      {inView && <SnowmanFigure />}
    </div>
  )
}
