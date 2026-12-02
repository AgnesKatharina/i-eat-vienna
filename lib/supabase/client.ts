import { createBrowserClient } from "@supabase/ssr"

export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    // The v0 preview embeds the app in an iframe, where SameSite=Lax cookies are blocked
    cookieOptions: process.env.NODE_ENV !== "production" ? { sameSite: "none", secure: true } : undefined,
  })
}
