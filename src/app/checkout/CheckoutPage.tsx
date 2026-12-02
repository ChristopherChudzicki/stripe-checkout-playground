"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { loadStripe } from "@stripe/stripe-js"
import { priceBasket } from "@/lib/cart"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { detailsComplete, usePlayground, type PlaygroundState } from "@/lib/playground"
import { BackLink, Card, CheckoutSteps, Columns, Heading, OrderSummary, TextLink } from "@/components/ui"
import { ExperimentLog, useExperimentLog } from "@/components/experiment"
import { EmbeddedView } from "./EmbeddedView"
import { FormView } from "./FormView"
import { ElementsView } from "./ElementsView"

export type CheckoutViewProps = {
  stripePromise: ReturnType<typeof loadStripe>
  state: PlaygroundState
  log: ReturnType<typeof useExperimentLog>["log"]
  onSnapshot: (s: unknown) => void
  /** The "Back to address" link, which each view places beside its own actions. */
  back: React.ReactNode
  /**
   * Runs after the learner clicks Pay and before `confirm()`, for modes that
   * allow it. Rejecting stops the payment; its message is shown to the learner.
   */
  beforeConfirm?: () => Promise<void>
}

export default function CheckoutPage({
  modeKey,
  publishableKey,
}: {
  modeKey: Exclude<ModeKey, "hosted">
  publishableKey: string
}) {
  const mode = modeInfo(modeKey)
  const cartHref = `/?mode=${mode.key}`
  const addressHref = `/address?mode=${mode.key}`
  const router = useRouter()
  const { state, hydrated } = usePlayground()
  const stripePromise = React.useMemo(() => loadStripe(publishableKey), [publishableKey])
  const { entries, log } = useExperimentLog()
  const [snapshot, setSnapshot] = React.useState<unknown>()
  const ready = hydrated && state.inCart && state.addressOnFile && detailsComplete(state.details)

  React.useEffect(() => {
    if (hydrated && !ready) router.replace(state.inCart ? addressHref : cartHref)
  }, [hydrated, ready, router, state.inCart, addressHref, cartHref])

  const view: CheckoutViewProps = {
    stripePromise,
    state,
    log,
    onSnapshot: setSnapshot,
    back: <BackLink href={addressHref}>Back to address</BackLink>,
  }

  const payment = (
    <Card>
      <Heading>Payment</Heading>
      {!ready ? (
        <p>Loading&hellip;</p>
      ) : mode.key === "embedded" ? (
        <EmbeddedView {...view} />
      ) : mode.key === "form" ? (
        <FormView {...view} />
      ) : (
        <ElementsView {...view} />
      )}
    </Card>
  )

  return (
    <>
      <CheckoutSteps current="payment" mode={mode} />
      {mode.key === "embedded" ? (
        // Stripe's embedded page draws its own order summary.
        payment
      ) : (
        <Columns>
          {payment}
          <OrderSummary basket={priceBasket(state)}>
            <TextLink href={cartHref} style={{ display: "inline-block", marginTop: 16 }}>
              Edit cart
            </TextLink>
          </OrderSummary>
        </Columns>
      )}
      <ExperimentLog
        entries={entries}
        snapshot={snapshot}
        snapshotLabel={mode.key === "elements" ? "Latest session object from useCheckoutElements()" : undefined}
      />
    </>
  )
}
