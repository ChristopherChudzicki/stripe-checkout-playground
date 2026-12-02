"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@mitodl/smoot-design"
import { CheckoutElementsProvider, PaymentElement, useCheckoutElements } from "@stripe/react-stripe-js/checkout"
import { createClientSecret } from "@/lib/api"
import { LEARN_APPEARANCE } from "@/lib/appearance"
import { returnPath } from "@/lib/modes"
import { usePlayground } from "@/lib/playground"
import { Notice, StepActions } from "@/components/ui"
import { StripeRegion } from "@/components/experiment"
import type { CheckoutViewProps } from "./CheckoutPage"

function Payment({ log, onSnapshot, back, beforeConfirm }: Omit<CheckoutViewProps, "stripePromise" | "state">) {
  const result = useCheckoutElements()
  const { landing } = usePlayground().state
  const router = useRouter()
  const [error, setError] = React.useState<string>()
  const [busy, setBusy] = React.useState<string>()

  const checkout = result.type === "success" ? result.checkout : undefined
  // The hook can hand back a new object on every render, so key the snapshot
  // on the fields that matter rather than on object identity.
  const sessionKey = checkout
    ? JSON.stringify([checkout.canConfirm, checkout.total.total.amount, checkout.billingAddress])
    : ""
  const latest = React.useRef(checkout)
  latest.current = checkout
  React.useEffect(() => {
    if (latest.current) onSnapshot(JSON.parse(JSON.stringify(latest.current)))
  }, [sessionKey, onSnapshot])

  if (result.type === "loading") return <p>Loading payment form&hellip;</p>
  if (result.type === "error") return <Notice kind="error">{result.error.message}</Notice>
  const c = result.checkout

  const pay = async () => {
    setError(undefined)
    // Stripe's actions can throw as well as return {type: "error"}.
    try {
      if (beforeConfirm) {
        setBusy("Checking your address…")
        log("running checks before confirm()")
        await beforeConfirm()
      }
      setBusy("Paying…")
      log("calling confirm()")
      const res = await c.confirm({ redirect: "if_required" })
      log("confirm result", res.type === "error" ? res.error : { type: res.type, status: res.session.status })
      if (res.type === "error") throw new Error(res.error.message)
      router.push(returnPath(landing, "elements", encodeURIComponent(c.id)))
    } catch (err) {
      log("payment stopped", String(err))
      setError((err as Error).message)
      setBusy(undefined)
    }
  }

  return (
    <>
      <StripeRegion>
        <PaymentElement
          options={{
            // Link adds its own rows (Bank, Klarna) even on a card-only session.
            wallets: { link: "never" },
          }}
        />
      </StripeRegion>
      {error && (
        <Notice kind="error" style={{ marginTop: 16 }}>
          {error}
        </Notice>
      )}
      <StepActions>
        {back}
        <Button variant="primary" onClick={pay} disabled={!!busy || !c.canConfirm}>
          {busy ?? `Pay ${c.total.total.amount}`}
        </Button>
      </StepActions>
    </>
  )
}

export function ElementsView({ stripePromise, state, log, onSnapshot, back, beforeConfirm }: CheckoutViewProps) {
  // The provider reads its options once, so create the session once per mount.
  const [clientSecret] = React.useState(() =>
    createClientSecret("elements", { discountCode: state.discountCode, landing: state.landing }).then((secret) => {
      log("created elements session", { discountCode: state.discountCode, landing: state.landing })
      return secret
    }),
  )

  return (
    <CheckoutElementsProvider
      stripe={stripePromise}
      options={{ clientSecret, elementsOptions: { appearance: LEARN_APPEARANCE } }}
    >
      <Payment log={log} onSnapshot={onSnapshot} back={back} beforeConfirm={beforeConfirm} />
    </CheckoutElementsProvider>
  )
}
