import type { ModeKey } from "@/lib/modes"
import ReceiptPage from "./ReceiptPage"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { session_id, mode } = await searchParams
  return (
    <ReceiptPage
      sessionId={typeof session_id === "string" ? session_id : undefined}
      modeKey={typeof mode === "string" ? (mode as ModeKey) : undefined}
    />
  )
}
