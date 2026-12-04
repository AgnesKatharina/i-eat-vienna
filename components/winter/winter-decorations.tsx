"use client"

import { useSyncExternalStore } from "react"
import { Snowfall } from "./snowfall"
import { InlineSnowman, Snowman } from "./snowman"

function isWinterSeason() {
  const now = new Date()
  const month = now.getMonth()
  return month === 11 || (month === 0 && now.getDate() <= 6)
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
    </>
  )
}

export function MobileSnowman() {
  const isWinter = useIsWinter()
  if (!isWinter) return null
  return <InlineSnowman />
}
