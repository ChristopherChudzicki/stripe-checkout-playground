import { MODES } from "@/lib/modes"
import { publishableKey } from "@/lib/stripeServer"
import TabbedCheckout from "./TabbedCheckout"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { mode, canceled } = await searchParams
  const found = MODES.find((m) => m.key === mode) ?? MODES[0]
  return (
    <TabbedCheckout
      modeKey={found.key}
      // Hosted never loads Stripe.js on our page, so it needs no publishable key.
      publishableKey={found.key === "hosted" ? undefined : publishableKey()}
      canceled={canceled === "1"}
    />
  )
}
