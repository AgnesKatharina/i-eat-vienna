"use client"

import { useSyncExternalStore } from "react"
import { Snowfall } from "./snowfall"
import { InlineSnowman, Snowman } from "./snowman"
import { WinterDogs } from "./winter-dogs"

function isWinterSeason() {
  const month = new Date().getMonth()
  return month === 11 || month === 0
}

const subscribe = () => () => {}

function useIsWinter() {
  return useSyncExternalStore(subscribe, isWinterSeason, () => false)
}

export function WinterDecorations() {
  const isWinter = useIsWinter()
  if (!isWinter) return null

  return (
    <>
      <Snowfall />
      <Snowman />
      <div className="fixed bottom-3 left-40 right-0 z-30 hidden md:block">
        <WinterDogs className="w-full" />
      </div>
    </>
  )
}

export function MobileSnowman() {
  const isWinter = useIsWinter()
  if (!isWinter) return null
  return (
    <div className="mt-12 flex w-full flex-col items-center md:hidden">
      <InlineSnowman />
      <WinterDogs compact className="w-full max-w-xs" />
    </div>
  )
}
