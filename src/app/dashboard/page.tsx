import type { ModeKey } from "@/lib/modes"
import DashboardPage from "./DashboardPage"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { session_id, mode } = await searchParams
  return (
    <DashboardPage
      sessionId={typeof session_id === "string" ? session_id : undefined}
      modeKey={typeof mode === "string" ? (mode as ModeKey) : undefined}
    />
  )
}
