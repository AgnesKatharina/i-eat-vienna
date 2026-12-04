"use client"

import { useSyncExternalStore } from "react"
import { Snowfall } from "./snowfall"
import { Snowman } from "./snowman"

function isWinterSeason() {
  const now = new Date()
  const month = now.getMonth()
  return month === 11 || (month === 0 && now.getDate() <= 6)
}

const subscribe = () => () => {}

export function WinterDecorations() {
  const isWinter = useSyncExternalStore(subscribe, isWinterSeason, () => false)
  if (!isWinter) return null

  return (
    <>
      <Snowfall />
      <Snowman />
    </>
  )
}
