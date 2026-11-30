"use client"

import React from "react"
import { styled } from "@mitodl/smoot-design"
import { getSessionSummary } from "@/lib/api"
import type { SessionSummary } from "@/app/api/checkout-sessions/[id]/route"
import { money } from "@/lib/cart"

/** The Stripe session behind `?session_id=`, as the confirmation pages show it. */
export function useSessionSummary(sessionId: string | undefined) {
  const [summary, setSummary] = React.useState<SessionSummary>()
  const [error, setError] = React.useState<string>()
  React.useEffect(() => {
    if (!sessionId) {
      setError("No session_id in the URL.")
      return
    }
    getSessionSummary(sessionId).then(setSummary, (err: Error) => setError(err.message))
  }, [sessionId])
  const paid = summary?.status === "complete" && summary.paymentStatus === "paid"
  return { summary, error, paid }
}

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

export function ReceiptDetails({ summary }: { summary: SessionSummary }) {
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
    <>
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
    </>
  )
}
