"use client"

import React from "react"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { ReceiptDetails, useSessionSummary } from "@/components/Receipt"
import { BackLink, Card, Heading, Notice } from "@/components/ui"

/** A stand-in for Learn's receipt page, which the dashboard alert links to. */
export default function ReceiptPage({ sessionId, modeKey }: { sessionId?: string; modeKey?: ModeKey }) {
  const { summary, error } = useSessionSummary(sessionId)
  const mode = modeInfo(modeKey)

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <div style={{ marginBottom: 16 }}>
        <BackLink href={`/dashboard?mode=${mode.key}`}>Back to dashboard</BackLink>
      </div>
      <Card>
        <Heading>Receipt</Heading>
        {error && <Notice kind="error">{error}</Notice>}
        {!summary && !error && <p>Loading&hellip;</p>}
        {summary && <ReceiptDetails summary={summary} />}
      </Card>
    </div>
  )
}
