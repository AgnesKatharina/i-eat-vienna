import Image from "next/image"
import { cn } from "@/lib/utils"

export function WinterDogs({ className }: { className?: string }) {
  return (
    <Image
      src="/images/winter-dogs.png"
      alt="Ein hellbrauner Dobermann und zwei Schäferhunde sitzen nebeneinander"
      width={1376}
      height={768}
      className={cn("pointer-events-none h-auto select-none mix-blend-multiply", className)}
    />
  )
}
