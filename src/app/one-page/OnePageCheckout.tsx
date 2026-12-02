"use client"

import React from "react"
import { Button, styled } from "@mitodl/smoot-design"
import { loadStripe } from "@stripe/stripe-js"
import { RiCheckLine, RiLockLine } from "@remixicon/react"
import { PRODUCT, priceBasket } from "@/lib/cart"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { createSession, runExportCheck } from "@/lib/api"
import {
  detailsComplete,
  detailsKey,
  updatePlayground,
  usePlayground,
  type PlaygroundState,
} from "@/lib/playground"
import { Card, Heading, Muted, Notice, OrderSummary, StepActions } from "@/components/ui"
import { ProductCard } from "@/components/cart/ProductCard"
import { DiscountCodeField } from "@/components/cart/DiscountCodeField"
import { AddressFields } from "@/components/cart/AddressFields"
import { AddressIntro } from "@/components/cart/AddressIntro"
import { ExperimentLog, useExperimentLog } from "@/components/experiment"
import type { CheckoutViewProps } from "@/app/checkout/CheckoutPage"
import { EmbeddedView } from "@/app/checkout/EmbeddedView"
import { FormView } from "@/app/checkout/FormView"
import { ElementsView } from "@/app/checkout/ElementsView"

type SectionKey = "cart" | "address" | "payment"
const sectionId = (key: SectionKey) => `section-${key}`

const PageTitle = styled.h1(({ theme }) => ({ ...theme.typography.h3, margin: "0 0 24px" }))

/**
 * Every section on one scrolling page, with the order summary sticking beside
 * them. One-column screens put the summary right after the cart instead.
 */
const Layout = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) minmax(0, 340px)",
  gridTemplateAreas: '"cart summary" "address summary" "payment summary"',
  gap: "24px",
  alignItems: "start",
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
    gridTemplateAreas: '"cart" "summary" "address" "payment"',
    gap: "16px",
  },
}))

const SummarySlot = styled.div(({ theme }) => ({
  gridArea: "summary",
  position: "sticky",
  top: "24px",
  alignSelf: "start",
  minWidth: 0,
  [theme.breakpoints.down("md")]: { position: "static" },
}))

const Section = styled(Card)({ minWidth: 0, scrollMarginTop: "24px" })

const Locked = styled.div(({ theme }) => ({
  ...theme.typography.body2,
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "24px",
  borderRadius: "6px",
  border: `1px dashed ${theme.custom.colors.silverGrayLight}`,
  color: theme.custom.colors.silverGrayDark,
}))

const Confirmed = styled.p(({ theme }) => ({
  ...theme.typography.body2,
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  margin: 0,
  color: theme.custom.colors.green,
}))

const scrollToSection = (key: SectionKey) =>
  document.getElementById(sectionId(key))?.scrollIntoView({ behavior: "smooth", block: "start" })

export default function OnePageCheckout({
  modeKey,
  publishableKey,
  canceled,
}: {
  modeKey: ModeKey
  publishableKey: string | undefined
  canceled: boolean
}) {
  const mode = modeInfo(modeKey)
  const { state, hydrated } = usePlayground()
  const basket = priceBasket(state)
  const stripePromise = React.useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey])
  const { entries, log } = useExperimentLog()
  const [snapshot, setSnapshot] = React.useState<unknown>()

  const [showAddressErrors, setShowAddressErrors] = React.useState(false)

  // Hosted and embedded charge on Stripe's own Pay button, so their payment
  // opens only for the exact details the export check passed, and editing any
  // field locks it again. Form and Elements charge only when our code calls
  // confirm(), so they stay open and run the check at Pay instead.
  const checkAtPay = mode.hookBeforeCharge
  const checked = hydrated && state.checkedDetails === detailsKey(state.details)
  const changedSinceCheck = hydrated && state.checkedDetails !== null && !checked
  const paymentOpen = hydrated && !!basket.product && (checkAtPay || checked)

  // Read at Pay time, not when the payment form last rendered.
  const latest = React.useRef(state)
  latest.current = state
  const beforeConfirm = React.useCallback(async () => {
    const { details, exportCheck } = latest.current
    if (!detailsComplete(details)) {
      setShowAddressErrors(true)
      scrollToSection("address")
      throw new Error("Complete your address above, then pay.")
    }
    setShowAddressErrors(false)
    // Paying saves the address to the learner's profile.
    updatePlayground({ addressOnFile: true })
    try {
      await runExportCheck(exportCheck === "fail")
      updatePlayground({ checkedDetails: detailsKey(details) })
    } catch (err) {
      updatePlayground({ checkedDetails: null })
      throw err
    }
  }, [])

  // Coming back from the hosted page's back arrow: return to where the learner left.
  const [cameBack, setCameBack] = React.useState(false)
  React.useEffect(() => {
    if (!hydrated || !canceled || cameBack) return
    setCameBack(true)
    requestAnimationFrame(() => scrollToSection(paymentOpen ? "payment" : "address"))
  }, [hydrated, canceled, cameBack, paymentOpen])

  return (
    <>
      <PageTitle>Checkout</PageTitle>
      <Layout>
        <Section id={sectionId("cart")} style={{ gridArea: "cart" }} aria-labelledby="heading-cart">
          <CartSection />
        </Section>

        <Section id={sectionId("address")} style={{ gridArea: "address" }} aria-labelledby="heading-address">
          {basket.product ? (
            <AddressSection
              state={state}
              checked={checked}
              checkAtPay={checkAtPay}
              showErrors={showAddressErrors}
              setShowErrors={setShowAddressErrors}
              onPassed={() => requestAnimationFrame(() => scrollToSection("payment"))}
            />
          ) : (
            <>
              <Heading as="h2" id="heading-address">
                Your address
              </Heading>
              <Muted>Add a program to your cart first.</Muted>
            </>
          )}
        </Section>

        <Section id={sectionId("payment")} style={{ gridArea: "payment" }} aria-labelledby="heading-payment">
          <Heading as="h2" id="heading-payment">
            Payment
          </Heading>
          {canceled && paymentOpen && (
            <Notice kind="warn" style={{ marginBottom: 24 }}>
              You left the payment page without paying. Nothing was charged.
            </Notice>
          )}
          {paymentOpen ? (
            <PaymentBody
              // A new basket total needs a new session: hosted and embedded
              // sessions can't change price once created.
              key={state.discountCode ?? ""}
              mode={mode.key}
              state={state}
              view={
                stripePromise && {
                  stripePromise,
                  state,
                  log,
                  onSnapshot: setSnapshot,
                  back: null,
                  beforeConfirm: checkAtPay ? beforeConfirm : undefined,
                }
              }
            />
          ) : (
            <Locked>
              <RiLockLine size={20} aria-hidden />
              {changedSinceCheck
                ? "Your address changed. Confirm it above to continue."
                : "Payment opens once your address is confirmed."}
            </Locked>
          )}
        </Section>

        <SummarySlot>
          <OrderSummary basket={basket}>
            {basket.product && <DiscountCodeField current={state.discountCode} />}
          </OrderSummary>
        </SummarySlot>
      </Layout>
      {mode.key !== "hosted" && (
        <ExperimentLog
          entries={entries}
          snapshot={snapshot}
          snapshotLabel={mode.key === "elements" ? "Latest session object from useCheckoutElements()" : undefined}
        />
      )}
    </>
  )
}

function CartSection() {
  const { state } = usePlayground()
  const basket = priceBasket(state)
  return (
    <>
      <Heading as="h2" id="heading-cart">
        Your cart
      </Heading>
      {basket.product ? (
        <ProductCard product={basket.product} onRemove={() => updatePlayground({ inCart: false })} />
      ) : (
        <>
          <p style={{ marginTop: 0 }}>Your cart is empty.</p>
          <Button variant="secondary" size="small" onClick={() => updatePlayground({ inCart: true })}>
            Put {PRODUCT.name} back
          </Button>
        </>
      )}
    </>
  )
}

function AddressSection({
  state,
  checked,
  checkAtPay,
  showErrors,
  setShowErrors,
  onPassed,
}: {
  state: PlaygroundState
  checked: boolean
  /** The check runs when the learner pays, so this section has no button of its own. */
  checkAtPay: boolean
  showErrors: boolean
  setShowErrors: (show: boolean) => void
  onPassed: () => void
}) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string>()

  const proceed = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(undefined)
    if (!detailsComplete(state.details)) {
      setShowErrors(true)
      return
    }
    setShowErrors(false)
    // Continuing saves the address to the learner's profile.
    updatePlayground({ addressOnFile: true })
    const key = detailsKey(state.details)
    setBusy(true)
    try {
      // The check runs before any payment UI loads: hosted and embedded have
      // no hook between the learner's click on Pay and the charge.
      await runExportCheck(state.exportCheck === "fail")
      updatePlayground({ checkedDetails: key })
      onPassed()
    } catch (err) {
      updatePlayground({ checkedDetails: null })
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={proceed} noValidate>
      <AddressIntro as="h2" id="heading-address" />
      <AddressFields details={state.details} showErrors={showErrors} />
      {error && (
        <Notice kind="error" style={{ marginTop: 24 }}>
          {error}
        </Notice>
      )}
      {!checkAtPay && (
        <StepActions style={{ justifyContent: "flex-end" }}>
          {checked ? (
            <Confirmed>
              <RiCheckLine size={18} aria-hidden />
              Address confirmed
            </Confirmed>
          ) : (
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Checking your address…" : "Continue to payment"}
            </Button>
          )}
        </StepActions>
      )}
    </form>
  )
}

function PaymentBody({
  mode,
  state,
  view,
}: {
  mode: ModeKey
  state: PlaygroundState
  view: CheckoutViewProps | null
}) {
  if (mode === "hosted") return <HostedPayment state={state} />
  if (!view) return <Notice kind="error">This mode needs a publishable key.</Notice>
  if (mode === "embedded") return <EmbeddedView {...view} />
  if (mode === "form") return <FormView {...view} />
  return <ElementsView {...view} />
}

/** Hosted payment happens on Stripe's page, so this section only sends the learner there. */
function HostedPayment({ state }: { state: PlaygroundState }) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string>()

  const pay = async () => {
    setError(undefined)
    setBusy(true)
    try {
      const res = await createSession("hosted_page", {
        branding: state.branding,
        discountCode: state.discountCode,
        landing: state.landing,
        layout: "onePage",
      })
      if (!("url" in res)) throw new Error("Expected a redirect URL")
      window.location.assign(res.url)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <>
      <Muted style={{ marginTop: 0 }}>
        You&apos;ll enter your card on a secure payment page, then come back to MIT Learn.
      </Muted>
      {error && (
        <Notice kind="error" style={{ marginTop: 16 }}>
          {error}
        </Notice>
      )}
      <StepActions style={{ justifyContent: "flex-end" }}>
        <Button variant="primary" onClick={pay} disabled={busy}>
          {busy ? "Loading payment…" : "Continue to payment"}
        </Button>
      </StepActions>
    </>
  )
}
