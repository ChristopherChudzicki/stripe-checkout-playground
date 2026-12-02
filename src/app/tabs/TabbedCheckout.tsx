"use client"

import React from "react"
import { Button, styled } from "@mitodl/smoot-design"
import { loadStripe } from "@stripe/stripe-js"
import { RiCheckLine, RiLockLine } from "@remixicon/react"
import { PRODUCT, money, priceBasket } from "@/lib/cart"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { createSession, runExportCheck } from "@/lib/api"
import {
  COUNTRIES,
  detailsComplete,
  detailsKey,
  updatePlayground,
  usePlayground,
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

type TabKey = "cart" | "address" | "payment"
const TAB_KEYS: TabKey[] = ["cart", "address", "payment"]

const PageTitle = styled.h1(({ theme }) => ({ ...theme.typography.h3, margin: "0 0 24px" }))

/**
 * Tabs, the open tab, and the order summary. The summary drops under the
 * panel on medium screens, and the tabs turn into a row on small ones.
 */
const Layout = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "220px minmax(0, 1fr) minmax(0, 320px)",
  gridTemplateAreas: '"tabs panel summary"',
  gap: "24px",
  alignItems: "start",
  [theme.breakpoints.down("lg")]: {
    gridTemplateColumns: "200px minmax(0, 1fr)",
    gridTemplateAreas: '"tabs panel" "tabs summary"',
  },
  [theme.breakpoints.down("md")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
    gridTemplateAreas: '"tabs" "panel" "summary"',
    gap: "16px",
  },
}))

const TabList = styled.div(({ theme }) => ({
  gridArea: "tabs",
  display: "flex",
  flexDirection: "column",
  backgroundColor: theme.custom.colors.white,
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderRadius: "8px",
  padding: "8px 0",
  [theme.breakpoints.down("md")]: { flexDirection: "row", padding: 0, overflow: "hidden" },
}))

const Tab = styled.button(({ theme }) => ({
  display: "flex",
  gap: "12px",
  alignItems: "flex-start",
  textAlign: "left",
  width: "100%",
  padding: "14px 20px",
  background: "none",
  border: "none",
  font: "inherit",
  color: theme.custom.colors.darkGray2,
  cursor: "pointer",
  "& .label": { ...theme.typography.subtitle2, display: "block" },
  "& .status": {
    ...theme.typography.body3,
    display: "block",
    color: theme.custom.colors.silverGrayDark,
    marginTop: "2px",
  },
  "& .dot": {
    ...theme.typography.subtitle3,
    flex: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "24px",
    height: "24px",
    borderRadius: "50%",
    boxSizing: "border-box",
    border: `1px solid ${theme.custom.colors.silverGrayLight}`,
    color: theme.custom.colors.silverGrayDark,
  },
  "&[data-done] .dot": {
    border: "none",
    backgroundColor: theme.custom.colors.red,
    color: theme.custom.colors.white,
  },
  "&[aria-selected='true']": {
    backgroundColor: theme.custom.colors.lightGray1,
    boxShadow: `inset 3px 0 0 ${theme.custom.colors.red}`,
  },
  "&[aria-disabled='true']": {
    cursor: "not-allowed",
    color: theme.custom.colors.silverGrayDark,
  },
  "&:hover:not([aria-disabled='true']) .label": { textDecoration: "underline" },
  "&:focus-visible": { outline: `2px solid ${theme.custom.colors.red}`, outlineOffset: "-2px" },
  [theme.breakpoints.down("md")]: {
    flex: "1 1 0",
    minWidth: 0,
    flexDirection: "column",
    alignItems: "center",
    textAlign: "center",
    gap: "6px",
    padding: "12px 8px",
    "&[aria-selected='true']": {
      boxShadow: `inset 0 -3px 0 ${theme.custom.colors.red}`,
    },
    "& .status": { display: "none" },
  },
}))

const Panel = styled(Card)({ gridArea: "panel", minWidth: 0 })
const SummarySlot = styled.div({ gridArea: "summary", minWidth: 0 })

const COUNTRY_NAMES = Object.fromEntries(COUNTRIES)

export default function TabbedCheckout({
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
  const [selected, setSelected] = React.useState<TabKey>("cart")
  const tabRefs = React.useRef<Partial<Record<TabKey, HTMLButtonElement | null>>>({})

  // Payment opens only for the exact details the export check passed;
  // editing any field locks it again until the check runs on the new ones.
  const checked = hydrated && state.checkedDetails === detailsKey(state.details)
  const enabled: Record<TabKey, boolean> = {
    cart: true,
    address: hydrated && !!basket.product,
    payment: hydrated && !!basket.product && checked,
  }
  const current: TabKey = enabled[selected] ? selected : "cart"

  // Coming back from the hosted page's back arrow: return to where the learner left.
  const [cameBack, setCameBack] = React.useState(false)
  React.useEffect(() => {
    if (!hydrated || !canceled || cameBack) return
    setCameBack(true)
    setSelected(enabled.payment ? "payment" : "address")
  }, [hydrated, canceled, cameBack, enabled.payment])

  const select = (key: TabKey, focus = false) => {
    if (!enabled[key]) return
    setSelected(key)
    if (focus) tabRefs.current[key]?.focus()
  }

  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const open = TAB_KEYS.filter((k) => enabled[k])
    const next = open[(open.indexOf(current) + step + open.length) % open.length]
    select(next, true)
  }

  const a = state.details
  const tabs: { key: TabKey; label: string; status: string; done: boolean }[] = [
    {
      key: "cart",
      label: "Cart",
      status: basket.product ? PRODUCT.name : "Empty",
      done: !!basket.product,
    },
    {
      key: "address",
      label: "Address",
      status: checked
        ? [a.city, COUNTRY_NAMES[a.country]].filter(Boolean).join(", ")
        : state.addressOnFile && detailsComplete(a)
          ? "Confirm your address"
          : "Required to enroll",
      done: checked,
    },
    {
      key: "payment",
      label: "Payment",
      status: enabled.payment ? money(basket.totalCents) : "After your address",
      done: false,
    },
  ]

  return (
    <>
      <PageTitle>Checkout</PageTitle>
      <Layout>
        <TabList role="tablist" aria-orientation="vertical" aria-label="Checkout" onKeyDown={onTabKeyDown}>
          {tabs.map((t, i) => (
            <Tab
              key={t.key}
              ref={(el) => {
                tabRefs.current[t.key] = el
              }}
              type="button"
              role="tab"
              id={`tab-${t.key}`}
              aria-controls={`panel-${t.key}`}
              aria-selected={current === t.key}
              aria-disabled={!enabled[t.key]}
              tabIndex={current === t.key ? 0 : -1}
              data-done={t.done || undefined}
              onClick={() => select(t.key)}
            >
              <span className="dot" aria-hidden>
                {!enabled[t.key] ? <RiLockLine size={14} /> : t.done ? <RiCheckLine size={16} /> : i + 1}
              </span>
              <span>
                <span className="label">{t.label}</span>
                <span className="status">{t.status}</span>
              </span>
            </Tab>
          ))}
        </TabList>

        <Panel role="tabpanel" id={`panel-${current}`} aria-labelledby={`tab-${current}`}>
          {current === "cart" && <CartPanel onContinue={() => select("address")} />}
          {current === "address" && (
            <AddressPanel state={state} onPassed={() => setSelected("payment")} />
          )}
          {current === "payment" && (
            <PaymentPanel
              // A new basket total needs a new session: hosted and embedded
              // sessions can't change price once created.
              key={state.discountCode ?? ""}
              mode={mode.key}
              state={state}
              canceled={canceled}
              view={
                stripePromise && {
                  stripePromise,
                  state,
                  log,
                  onSnapshot: setSnapshot,
                  back: <TextButton onClick={() => select("address", true)}>Back to address</TextButton>,
                }
              }
            />
          )}
        </Panel>

        <SummarySlot>
          <OrderSummary basket={basket}>{basket.product && <DiscountCodeField current={state.discountCode} />}</OrderSummary>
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

function CartPanel({ onContinue }: { onContinue: () => void }) {
  const { state, hydrated } = usePlayground()
  const basket = priceBasket(state)
  return (
    <>
      <Heading as="h2">Your cart</Heading>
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
      <StepActions style={{ justifyContent: "flex-end" }}>
        <Button variant="primary" onClick={onContinue} disabled={!hydrated || !basket.product}>
          Continue to address
        </Button>
      </StepActions>
    </>
  )
}

function AddressPanel({ state, onPassed }: { state: PlaygroundState; onPassed: () => void }) {
  const [showErrors, setShowErrors] = React.useState(false)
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
      <AddressIntro as="h2" />
      <AddressFields details={state.details} showErrors={showErrors} />
      {error && (
        <Notice kind="error" style={{ marginTop: 24 }}>
          {error}
        </Notice>
      )}
      <StepActions style={{ justifyContent: "flex-end" }}>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Checking your address…" : "Continue to payment"}
        </Button>
      </StepActions>
    </form>
  )
}

function PaymentPanel({
  mode,
  state,
  canceled,
  view,
}: {
  mode: ModeKey
  state: PlaygroundState
  canceled: boolean
  view: CheckoutViewProps | null
}) {
  return (
    <>
      <Heading as="h2">Payment</Heading>
      {canceled && (
        <Notice kind="warn" style={{ marginBottom: 24 }}>
          You left the payment page without paying. Nothing was charged.
        </Notice>
      )}
      {mode === "hosted" ? (
        <HostedPayment state={state} />
      ) : !view ? (
        <Notice kind="error">This mode needs a publishable key.</Notice>
      ) : mode === "embedded" ? (
        <EmbeddedView {...view} />
      ) : mode === "form" ? (
        <FormView {...view} />
      ) : (
        <ElementsView {...view} />
      )}
    </>
  )
}

/** Hosted payment happens on Stripe's page, so this tab only sends the learner there. */
function HostedPayment({ state }: { state: PlaygroundState }) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string>()
  const total = priceBasket(state).totalCents

  const pay = async () => {
    setError(undefined)
    setBusy(true)
    try {
      const res = await createSession("hosted_page", {
        branding: state.branding,
        discountCode: state.discountCode,
        landing: state.landing,
        layout: "tabs",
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
          {busy ? "Loading payment…" : `Pay ${money(total)}`}
        </Button>
      </StepActions>
    </>
  )
}
