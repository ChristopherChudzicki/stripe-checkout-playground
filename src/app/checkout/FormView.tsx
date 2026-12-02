"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { CheckoutForm, CheckoutFormProvider, useCheckoutForm } from "@stripe/react-stripe-js/checkout"
import { createClientSecret } from "@/lib/api"
import { LEARN_APPEARANCE } from "@/lib/appearance"
import { returnPath } from "@/lib/modes"
import { usePlayground } from "@/lib/playground"
import { Notice, StepActions, TextButton } from "@/components/ui"
import { StripeRegion } from "@/components/experiment"
import type { CheckoutViewProps } from "./CheckoutPage"

function Form({
  log,
  beforeConfirm,
  onRestart,
}: Pick<CheckoutViewProps, "log" | "beforeConfirm"> & { onRestart: () => void }) {
  const result = useCheckoutForm()
  const { landing } = usePlayground().state
  const router = useRouter()
  const [error, setError] = React.useState<string>()
  const [stuck, setStuck] = React.useState(false)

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
          onConfirm={async (event) => {
            setError(undefined)
            if (beforeConfirm) {
              log("form emitted confirm; running checks before confirm()")
              try {
                await beforeConfirm()
              } catch (err) {
                // The confirm event has no way to decline it: the form stays
                // locked (greyed fields, a Pay button that does nothing) until
                // confirm() is called, and remounting doesn't unlock it. Only a
                // new session does.
                log("checks failed; not calling confirm()", String(err))
                setError((err as Error).message)
                setStuck(true)
                return
              }
            }
            log("calling confirm()")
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
          {stuck && (
            <>
              {" "}
              <TextButton onClick={onRestart}>Enter your card again</TextButton>
            </>
          )}
        </Notice>
      )}
    </>
  )
}

function FormSession({
  stripePromise,
  state,
  log,
  back,
  beforeConfirm,
  onRestart,
}: CheckoutViewProps & { onRestart: () => void }) {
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
        <Form log={log} beforeConfirm={beforeConfirm} onRestart={onRestart} />
      </CheckoutFormProvider>
      {back && <StepActions>{back}</StepActions>}
    </>
  )
}

export function FormView(props: CheckoutViewProps) {
  const [attempt, setAttempt] = React.useState(0)
  return <FormSession key={attempt} {...props} onRestart={() => setAttempt((a) => a + 1)} />
}
