"use client"

import React from "react"
import { Button, styled } from "@mitodl/smoot-design"
import { loadStripe } from "@stripe/stripe-js"
import { RiLockLine } from "@remixicon/react"
import { PRODUCT, priceBasket } from "@/lib/cart"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { createSession, runExportCheck } from "@/lib/api"
import {
  COUNTRIES,
  detailsComplete,
  detailsKey,
  updatePlayground,
  usePlayground,
  type Details,
  type PlaygroundState,
} from "@/lib/playground"
import { Card, Heading, Muted, Notice, OrderSummary, StepActions, TextButton } from "@/components/ui"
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

const SummaryRow = styled.div(({ theme }) => ({
  ...theme.typography.body2,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "16px",
  padding: "16px",
  borderRadius: "6px",
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  "& p": { margin: 0 },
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

  // The address is either a form or a summary with an Edit button, the same in
  // every mode. Payment shows only while it's a summary, so editing hides it.
  // `null` until hydrated, when a complete address on file starts as the summary.
  const [editing, setEditing] = React.useState<boolean | null>(null)
  // What Edit started from, so Cancel can put it back.
  const [beforeEdit, setBeforeEdit] = React.useState<Details | null>(null)
  React.useEffect(() => {
    if (!hydrated) return
    if (editing === null) setEditing(!(state.addressOnFile && detailsComplete(state.details)))
    // The sidebar can clear the address out from under the summary.
    else if (!editing && !detailsComplete(state.details)) setEditing(true)
  }, [hydrated, editing, state.addressOnFile, state.details])

  const checkAtPay = mode.hookBeforeCharge
  const checked = hydrated && state.checkedDetails === detailsKey(state.details)
  const paymentVisible = hydrated && !!basket.product && editing === false

  // Stripe's UI stays mounted, hidden, while the learner edits the address, so
  // a card already typed into Form or Elements survives the edit.
  const [paymentMounted, setPaymentMounted] = React.useState(false)
  React.useEffect(() => {
    if (paymentVisible) setPaymentMounted(true)
  }, [paymentVisible])

  // Read when the check runs, not when the payment form last rendered.
  const latest = React.useRef(state)
  latest.current = state
  const runCheck = React.useCallback(async () => {
    const { details, exportCheck } = latest.current
    try {
      await runExportCheck(exportCheck === "fail")
      updatePlayground({ checkedDetails: detailsKey(details) })
    } catch (err) {
      updatePlayground({ checkedDetails: null })
      throw err
    }
  }, [])

  const saveAddress = async () => {
    // Saving writes the address to the learner's profile, then checks it.
    updatePlayground({ addressOnFile: true })
    await runCheck()
    setEditing(false)
    setBeforeEdit(null)
    requestAnimationFrame(() => scrollToSection("payment"))
  }
  const editAddress = () => {
    setBeforeEdit(state.details)
    setEditing(true)
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`#${sectionId("address")} input`)?.focus())
  }
  const cancelEdit = () => {
    if (beforeEdit) updatePlayground({ details: beforeEdit })
    setBeforeEdit(null)
    setEditing(false)
  }

  // Coming back from the hosted page's back arrow: return to where the learner left.
  const [cameBack, setCameBack] = React.useState(false)
  React.useEffect(() => {
    if (!hydrated || editing === null || !canceled || cameBack) return
    setCameBack(true)
    requestAnimationFrame(() => scrollToSection(paymentVisible ? "payment" : "address"))
  }, [hydrated, editing, canceled, cameBack, paymentVisible])

  return (
    <>
      <PageTitle>Checkout</PageTitle>
      <Layout>
        <Section id={sectionId("cart")} style={{ gridArea: "cart" }} aria-labelledby="heading-cart">
          <CartSection />
        </Section>

        <Section id={sectionId("address")} style={{ gridArea: "address" }} aria-labelledby="heading-address">
          {basket.product ? (
            editing !== null && (
              <AddressSection
                details={state.details}
                editing={editing}
                canCancel={!!beforeEdit && detailsComplete(beforeEdit)}
                onEdit={editAddress}
                onCancel={cancelEdit}
                onSave={saveAddress}
              />
            )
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
          {canceled && paymentVisible && (
            <Notice kind="warn" style={{ marginBottom: 24 }}>
              You left the payment page without paying. Nothing was charged.
            </Notice>
          )}
          {!paymentVisible && (
            <Locked>
              <RiLockLine size={20} aria-hidden />
              {basket.product ? "Save your address above to continue to payment." : "Add a program to your cart first."}
            </Locked>
          )}
          {paymentMounted && (
            <div hidden={!paymentVisible}>
              <PaymentBody
                // A new basket total needs a new session: hosted and embedded
                // sessions can't change price once created.
                key={state.discountCode ?? ""}
                mode={mode.key}
                state={state}
                checked={checked}
                runCheck={runCheck}
                view={
                  stripePromise && {
                    stripePromise,
                    state,
                    log,
                    onSnapshot: setSnapshot,
                    back: null,
                    // Form and Elements charge only when our code calls
                    // confirm(), so the check runs again at Pay.
                    beforeConfirm: checkAtPay ? runCheck : undefined,
                  }
                }
              />
            </div>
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

const countryName = (code: string) => COUNTRIES.find(([c]) => c === code)?.[1] ?? code

function AddressSummary({ details, onEdit }: { details: Details; onEdit: () => void }) {
  const region = [details.state, details.postal_code].map((s) => s.trim()).filter(Boolean).join(" ")
  const address = [details.line1, details.line2, details.city, region, countryName(details.country)]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ")
  return (
    <SummaryRow>
      <div>
        <p>
          <strong>
            {details.firstName.trim()} {details.lastName.trim()}
          </strong>
        </p>
        <p>{address}</p>
      </div>
      <TextButton type="button" onClick={onEdit} aria-label="Edit your address">
        Edit
      </TextButton>
    </SummaryRow>
  )
}

function AddressSection({
  details,
  editing,
  canCancel,
  onEdit,
  onCancel,
  onSave,
}: {
  details: Details
  editing: boolean
  /** Whether there's a saved address to go back to. */
  canCancel: boolean
  onEdit: () => void
  onCancel: () => void
  /** Saves the address and runs the export check; rejects when the check fails. */
  onSave: () => Promise<void>
}) {
  const [showErrors, setShowErrors] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string>()

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(undefined)
    if (!detailsComplete(details)) {
      setShowErrors(true)
      return
    }
    setShowErrors(false)
    setBusy(true)
    try {
      await onSave()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <>
        <AddressIntro as="h2" id="heading-address" />
        <AddressSummary details={details} onEdit={onEdit} />
      </>
    )
  }
  return (
    <form onSubmit={save} noValidate>
      <AddressIntro as="h2" id="heading-address" />
      <AddressFields details={details} showErrors={showErrors} />
      {error && (
        <Notice kind="error" style={{ marginTop: 24 }}>
          {error}
        </Notice>
      )}
      <StepActions style={{ justifyContent: "flex-end" }}>
        {canCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Checking your address…" : canCancel ? "Save address" : "Continue to payment"}
        </Button>
      </StepActions>
    </form>
  )
}

function PaymentBody({
  mode,
  state,
  checked,
  runCheck,
  view,
}: {
  mode: ModeKey
  state: PlaygroundState
  /** Whether the export check passed for the address as it stands. */
  checked: boolean
  runCheck: () => Promise<void>
  view: CheckoutViewProps | null
}) {
  if (mode === "hosted") return <HostedPayment state={state} checked={checked} runCheck={runCheck} />
  if (!view) return <Notice kind="error">This mode needs a publishable key.</Notice>
  if (mode === "embedded") {
    // Embedded charges on Stripe's own Pay button, so the check has to pass
    // before its form loads.
    return checked ? <EmbeddedView {...view} /> : <CheckBeforeLoading runCheck={runCheck} />
  }
  if (mode === "form") return <FormView {...view} />
  return <ElementsView {...view} />
}

/**
 * For an address that came from the profile and hasn't been checked on this
 * page: hosted and embedded need the check before anything of Stripe's loads.
 */
function CheckBeforeLoading({ runCheck }: { runCheck: () => Promise<void> }) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string>()
  const go = async () => {
    setError(undefined)
    setBusy(true)
    try {
      await runCheck()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      <StepActions style={{ justifyContent: "flex-end" }}>
        <Button variant="primary" onClick={go} disabled={busy}>
          {busy ? "Checking your address…" : "Continue to payment"}
        </Button>
      </StepActions>
    </>
  )
}

/** Hosted payment happens on Stripe's page, so this section only sends the learner there. */
function HostedPayment({
  state,
  checked,
  runCheck,
}: {
  state: PlaygroundState
  checked: boolean
  runCheck: () => Promise<void>
}) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string>()

  const pay = async () => {
    setError(undefined)
    setBusy(true)
    try {
      // MITx Online's checkout API runs the same check before it creates a session.
      if (!checked) await runCheck()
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
