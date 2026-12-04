import { LandingPage } from "@/components/landing-page"
import { UserHeader } from "@/components/user-header"
import { WinterDecorations } from "@/components/winter/winter-decorations"

export default function AppPage() {
  return (
    <>
      <UserHeader />
      <LandingPage />
      <WinterDecorations />
    </>
  )
}
