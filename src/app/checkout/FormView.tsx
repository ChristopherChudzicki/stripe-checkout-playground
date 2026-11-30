"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { CheckoutForm, CheckoutFormProvider, useCheckoutForm } from "@stripe/react-stripe-js/checkout"
import { createClientSecret } from "@/lib/api"
import { LEARN_APPEARANCE } from "@/lib/appearance"
import { returnPath } from "@/lib/modes"
import { usePlayground } from "@/lib/playground"
import { Notice, StepActions } from "@/components/ui"
import { StripeRegion } from "@/components/experiment"
import type { CheckoutViewProps } from "./CheckoutPage"

function Form({ log }: Pick<CheckoutViewProps, "log">) {
  const result = useCheckoutForm()
  const { landing } = usePlayground().state
  const router = useRouter()
  const [error, setError] = React.useState<string>()

  if (result.type === "loading") return <p>Loading payment form&hellip;</p>
  if (result.type === "error") return <Notice kind="error">{result.error.message}</Notice>
  const { checkout } = result

  return (
    <>
      <StripeRegion>
        <CheckoutForm
          // Stripe's promotion codes aren't MITx Online's discounts; codes go in on the Cart.
          options={{ features: { promotionCodeCollection: "never" } }}
          onReady={() => log("checkout form ready")}
          // Once the form emits confirm, it stays locked (greyed fields, a Pay
          // button that does nothing) until confirm() is called, so call it
          // unconditionally; checks belong before this page.
          onConfirm={async (event) => {
            setError(undefined)
            log("form emitted confirm; calling confirm()")
            try {
              const res = await checkout.confirm({ formConfirmEvent: event, redirect: "if_required" })
              log("confirm result", res.type === "error" ? res.error : { type: res.type })
              if (res.type === "error") {
                setError(res.error.message)
                return
              }
              router.push(returnPath(landing, "form", encodeURIComponent(checkout.id)))
            } catch (err) {
              // Stripe also throws (e.g. IntegrationError) rather than returning an error.
              log("confirm threw", String(err))
              setError((err as Error).message)
            }
          }}
        />
      </StripeRegion>
      {error && (
        <Notice kind="error" style={{ marginTop: 16 }}>
          {error}
        </Notice>
      )}
    </>
  )
}

export function FormView({ stripePromise, state, log, back }: CheckoutViewProps) {
  // The provider reads its options once, so create the session once per mount.
  const [clientSecret] = React.useState(() =>
    createClientSecret("form", { discountCode: state.discountCode, landing: state.landing }).then((secret) => {
      log("created form session", { discountCode: state.discountCode, landing: state.landing })
      return secret
    }),
  )
  return (
    <>
      <CheckoutFormProvider stripe={stripePromise} options={{ clientSecret, appearance: LEARN_APPEARANCE }}>
        <Form log={log} />
      </CheckoutFormProvider>
      <StepActions>{back}</StepActions>
    </>
  )
}
