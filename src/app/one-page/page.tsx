import { MODES } from "@/lib/modes"
import { publishableKey } from "@/lib/stripeServer"
import OnePageCheckout from "./OnePageCheckout"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { mode, canceled } = await searchParams
  const found = MODES.find((m) => m.key === mode) ?? MODES[0]
  return (
    <OnePageCheckout
      modeKey={found.key}
      // Hosted never loads Stripe.js on our page, so it needs no publishable key.
      publishableKey={found.key === "hosted" ? undefined : publishableKey()}
      canceled={canceled === "1"}
    />
  )
}
