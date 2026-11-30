"use client"

import React from "react"
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js"
import { createClientSecret } from "@/lib/api"
import { StepActions } from "@/components/ui"
import { StripeRegion } from "@/components/experiment"
import type { CheckoutViewProps } from "./CheckoutPage"

/** Stripe draws everything here, including its own order summary and Pay button. */
export function EmbeddedView({ stripePromise, state, log, back }: CheckoutViewProps) {
  const { discountCode, landing } = state
  const fetchClientSecret = React.useCallback(async () => {
    const secret = await createClientSecret("embedded_page", { discountCode, landing })
    log("created embedded_page session", { discountCode, landing })
    return secret
  }, [discountCode, landing, log])

  return (
    <>
      <StripeRegion>
        <EmbeddedCheckoutProvider
          stripe={stripePromise}
          options={{
            fetchClientSecret,
            onComplete: () => log("onComplete fired (Stripe then redirects to return_url)"),
          }}
        >
          <EmbeddedCheckout />
        </EmbeddedCheckoutProvider>
      </StripeRegion>
      <StepActions>{back}</StepActions>
    </>
  )
}
