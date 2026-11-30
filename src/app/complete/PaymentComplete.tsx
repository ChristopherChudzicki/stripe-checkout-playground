"use client"

import React from "react"
import { ButtonLink, styled } from "@mitodl/smoot-design"
import { RiCheckboxCircleFill } from "@remixicon/react"
import { priceBasket } from "@/lib/cart"
import { modeForUiMode, modeInfo, type ModeKey } from "@/lib/modes"
import { usePlayground } from "@/lib/playground"
import { Card, CheckoutSteps, Columns, Notice, OrderSummary, SectionHeading, TextButton } from "@/components/ui"
import { ReceiptDetails, useSessionSummary } from "@/components/Receipt"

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

export default function PaymentComplete({ sessionId, modeKey }: { sessionId?: string; modeKey?: ModeKey }) {
  const { state } = usePlayground()
  const { summary, error, paid } = useSessionSummary(sessionId)
  const [receiptOpen, setReceiptOpen] = React.useState(false)

  const mode = modeForUiMode(summary?.uiMode) ?? modeInfo(modeKey)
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
              {receiptOpen && (
                <section id="receipt" style={{ marginTop: 32 }}>
                  <SectionHeading>Receipt</SectionHeading>
                  <ReceiptDetails summary={summary} />
                </section>
              )}
            </>
          )}
        </Card>
        {basket.product && <OrderSummary basket={basket} totalLabel={paid ? "Total paid" : "Total"} />}
      </Columns>
    </>
  )
}
