import { redirect } from "next/navigation"
import { MODES, type ModeKey } from "@/lib/modes"
import { publishableKey } from "@/lib/stripeServer"
import CheckoutPage from "./CheckoutPage"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { mode } = await searchParams
  const found = MODES.find((m) => m.key === mode)
  if (!found) redirect("/")
  // Hosted payment happens on Stripe's page; the Address step sends learners there.
  if (found.key === "hosted") redirect("/address?mode=hosted")
  return (
    <CheckoutPage
      modeKey={found.key as Exclude<ModeKey, "hosted">}
      publishableKey={publishableKey()}
    />
  )
}
