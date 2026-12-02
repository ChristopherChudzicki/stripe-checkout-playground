"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@mitodl/smoot-design"
import { priceBasket } from "@/lib/cart"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { createSession, runExportCheck } from "@/lib/api"
import { detailsComplete, updatePlayground, usePlayground } from "@/lib/playground"
import { BackLink, Card, CheckoutSteps, Columns, Notice, OrderSummary, StepActions, TextLink } from "@/components/ui"
import { AddressFields } from "@/components/cart/AddressFields"
import { AddressIntro } from "@/components/cart/AddressIntro"

export default function AddressPage({ modeKey, canceled }: { modeKey: ModeKey | undefined; canceled: boolean }) {
  const mode = modeInfo(modeKey)
  const cartHref = `/?mode=${mode.key}`
  const router = useRouter()
  const { state, hydrated } = usePlayground()
  const basket = priceBasket(state)
  const [showErrors, setShowErrors] = React.useState(false)
  const [busy, setBusy] = React.useState<string>()
  const [error, setError] = React.useState<string>()

  React.useEffect(() => {
    if (hydrated && !state.inCart) router.replace(cartHref)
  }, [hydrated, state.inCart, router, cartHref])

  const proceed = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(undefined)
    if (!detailsComplete(state.details)) {
      setShowErrors(true)
      return
    }
    // Continuing saves the address to the learner's profile.
    updatePlayground({ addressOnFile: true })
    setShowErrors(false)
    try {
      // Every mode runs the check here, before any Stripe UI loads. Hosted and
      // embedded have no hook between the learner's click and the charge, so
      // this is the last place they can.
      setBusy("Checking your address…")
      await runExportCheck(state.exportCheck === "fail")
      if (mode.key === "hosted") {
        setBusy("Loading payment…")
        const res = await createSession("hosted_page", {
          branding: state.branding,
          discountCode: state.discountCode,
          landing: state.landing,
        })
        if (!("url" in res)) throw new Error("Expected a redirect URL")
        window.location.assign(res.url)
        return
      }
      router.push(`/checkout?mode=${mode.key}`)
    } catch (err) {
      setError((err as Error).message)
      setBusy(undefined)
    }
  }

  return (
    <>
      <CheckoutSteps current="address" mode={mode} />
      {canceled && (
        <Notice kind="warn" style={{ marginBottom: 24 }}>
          You left Stripe&apos;s page without paying. Nothing was charged.
        </Notice>
      )}
      <Columns>
        <Card>
          <form onSubmit={proceed} noValidate>
            <AddressIntro />
            <AddressFields details={state.details} showErrors={showErrors} />
            {error && (
              <Notice kind="error" style={{ marginTop: 24 }}>
                {error}
              </Notice>
            )}
            <StepActions>
              <BackLink href={cartHref}>Back to cart</BackLink>
              <Button type="submit" variant="primary" disabled={!hydrated || !!busy}>
                {busy ?? "Continue to payment"}
              </Button>
            </StepActions>
          </form>
        </Card>
        <OrderSummary basket={basket}>
          <TextLink href={cartHref} style={{ display: "inline-block", marginTop: 16 }}>
            Edit cart
          </TextLink>
        </OrderSummary>
      </Columns>
    </>
  )
}
