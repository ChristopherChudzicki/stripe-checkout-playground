"use client"

import React from "react"
import { ButtonLink, styled } from "@mitodl/smoot-design"
import { RiCheckboxCircleFill } from "@remixicon/react"
import { getSessionSummary } from "@/lib/api"
import type { SessionSummary } from "@/app/api/checkout-sessions/[id]/route"
import { money, priceBasket } from "@/lib/cart"
import { modeForUiMode, modeInfo, type ModeKey } from "@/lib/modes"
import { usePlayground } from "@/lib/playground"
import { Card, CheckoutSteps, Columns, Notice, OrderSummary, SectionHeading, TextButton } from "@/components/ui"

const DASHBOARD_URL = "https://rc.learn.mit.edu/dashboard"

const Title = styled.h1(({ theme }) => ({
  ...theme.typography.h4,
  display: "flex",
  alignItems: "center",
  gap: "8px",
  margin: "0 0 8px",
  "& svg": { color: theme.custom.colors.green, flex: "none" },
}))

const Body = styled.p(({ theme }) => ({ ...theme.typography.body1, margin: "0 0 24px" }))

const Details = styled.dl(({ theme }) => ({
  ...theme.typography.body2,
  display: "grid",
  gridTemplateColumns: "max-content 1fr",
  gap: "8px 24px",
  margin: 0,
  "& dt": { color: theme.custom.colors.silverGrayDark },
  "& dd": { margin: 0, wordBreak: "break-word" },
}))

const Playground = styled.details(({ theme }) => ({
  ...theme.typography.body3,
  marginTop: "24px",
  color: theme.custom.colors.silverGrayDark,
  "& > summary": { cursor: "pointer", marginBottom: "8px" },
}))

function Receipt({ summary }: { summary: SessionSummary }) {
  const a = summary.billingAddress
  const rows: [string, React.ReactNode][] = [
    ["Amount paid", summary.amountTotal == null ? "" : money(summary.amountTotal)],
    ["Email", summary.email],
    [
      "Card billing address",
      a ? [a.line1, a.city, a.state, a.postal_code, a.country].filter(Boolean).join(", ") : "(none collected)",
    ],
  ]
  return (
    <section id="receipt" style={{ marginTop: 32 }}>
      <SectionHeading>Receipt</SectionHeading>
      <Details>
        {rows.map(([k, v]) => (
          <React.Fragment key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </React.Fragment>
        ))}
      </Details>
      <Playground>
        <summary>Stripe session (playground only)</summary>
        <Details>
          <dt>ui_mode</dt>
          <dd>{summary.uiMode}</dd>
          <dt>client_reference_id</dt>
          <dd>{summary.clientReferenceId}</dd>
          <dt>Session</dt>
          <dd>{summary.id}</dd>
        </Details>
      </Playground>
    </section>
  )
}

export default function PaymentComplete({ sessionId, modeKey }: { sessionId?: string; modeKey?: ModeKey }) {
  const { state } = usePlayground()
  const [summary, setSummary] = React.useState<SessionSummary>()
  const [error, setError] = React.useState<string>()
  const [receiptOpen, setReceiptOpen] = React.useState(false)

  React.useEffect(() => {
    if (!sessionId) {
      setError("No session_id in the URL.")
      return
    }
    getSessionSummary(sessionId).then(setSummary, (err: Error) => setError(err.message))
  }, [sessionId])

  const mode = modeForUiMode(summary?.uiMode) ?? modeInfo(modeKey)
  const paid = summary?.status === "complete" && summary.paymentStatus === "paid"
  const basket = priceBasket(state)

  return (
    <>
      <CheckoutSteps current={paid ? "complete" : "payment"} mode={mode} />
      <Columns>
        <Card>
          {error && <Notice kind="error">{error}</Notice>}
          {!summary && !error && <p>Loading&hellip;</p>}
          {summary && !paid && (
            <Notice kind="warn">
              Session status &ldquo;{summary.status}&rdquo;, payment status &ldquo;{summary.paymentStatus}
              &rdquo;.
            </Notice>
          )}
          {summary && paid && (
            <>
              <Title>
                <RiCheckboxCircleFill size={28} aria-hidden />
                Payment complete
              </Title>
              <Body>
                You&apos;re enrolled in {basket.product?.name ?? "your program"}. We&apos;ve emailed your
                receipt to {summary.email}.{" "}
                <TextButton
                  type="button"
                  aria-expanded={receiptOpen}
                  aria-controls="receipt"
                  onClick={() => setReceiptOpen((o) => !o)}
                  style={{ fontSize: "inherit" }}
                >
                  {receiptOpen ? "Hide receipt" : "View receipt"}
                </TextButton>
              </Body>
              <ButtonLink href={DASHBOARD_URL} target="_blank" rel="noreferrer" variant="primary">
                Go to dashboard
              </ButtonLink>
              {receiptOpen && <Receipt summary={summary} />}
            </>
          )}
        </Card>
        {basket.product && <OrderSummary basket={basket} totalLabel={paid ? "Total paid" : "Total"} />}
      </Columns>
    </>
  )
}
