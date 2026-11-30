"use client"

import React from "react"
import Link from "next/link"
import { Alert, styled } from "@mitodl/smoot-design"
import { RiBookmarkLine, RiDashboardLine, RiEditLine, RiNotificationLine } from "@remixicon/react"
import { PRODUCT } from "@/lib/cart"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { updatePlayground, usePlayground } from "@/lib/playground"
import { useSessionSummary } from "@/components/Receipt"
import { Card } from "@/components/ui"

/** A stand-in for Learn's dashboard home: its tabs, its header, and the redirect alert under the header. */
const Layout = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "236px minmax(0, 1fr)",
  gap: "48px",
  alignItems: "start",
  [theme.breakpoints.down("md")]: { gridTemplateColumns: "1fr", gap: "24px" },
}))

const Nav = styled.nav(({ theme }) => ({
  ...theme.typography.subtitle2,
  backgroundColor: theme.custom.colors.white,
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderRadius: "8px",
  padding: "8px 0",
  "& ul": { listStyle: "none", margin: 0, padding: 0 },
  "& li": {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "12px 24px",
    color: theme.custom.colors.silverGrayDark,
  },
  "& li[aria-current='page']": {
    color: theme.custom.colors.darkGray2,
    boxShadow: `inset 3px 0 0 ${theme.custom.colors.red}`,
  },
}))

const Title = styled.h1(({ theme }) => ({
  ...theme.typography.h3,
  color: theme.custom.colors.black,
  margin: 0,
  paddingBottom: "16px",
  [theme.breakpoints.down("md")]: { ...theme.typography.h5 },
}))

const Subtitle = styled.p(({ theme }) => ({
  ...theme.typography.body1,
  color: theme.custom.colors.darkGray2,
  margin: 0,
}))

const AlertSlot = styled.div({ marginTop: "32px", "&:empty": { display: "none" } })

const SectionTitle = styled.h2(({ theme }) => ({ ...theme.typography.h5, margin: "40px 0 16px" }))

const AlertLink = styled(Link)({ color: "inherit", textDecoration: "underline" })

const Enrollment = styled(Card)(({ theme }) => ({
  display: "flex",
  gap: "16px",
  alignItems: "center",
  padding: "16px",
  "& img": { width: 96, height: 64, objectFit: "cover", borderRadius: "4px", flex: "none" },
  "& small": { ...theme.typography.body3, color: theme.custom.colors.silverGrayDark, display: "block" },
  "& strong": { ...theme.typography.subtitle1 },
}))

const Muted = styled.p(({ theme }) => ({ ...theme.typography.body2, color: theme.custom.colors.silverGrayDark }))

const TABS = [
  { label: "Home", icon: RiDashboardLine, current: true },
  { label: "My Lists", icon: RiBookmarkLine },
  { label: "Profile", icon: RiEditLine },
  { label: "Settings", icon: RiNotificationLine },
]

function RedirectAlert({ sessionId, mode }: { sessionId: string; mode: ModeKey }) {
  const { summary, error, paid } = useSessionSummary(sessionId)

  React.useEffect(() => {
    if (paid) updatePlayground({ enrolled: true })
  }, [paid])

  if (error) {
    return (
      <Alert severity="error" closable label="Payment Error - ">
        {error}
      </Alert>
    )
  }
  if (!summary) return null
  if (!paid) {
    // Learn's copy for an order MITx Online hasn't fulfilled yet.
    return (
      <Alert severity="success" label="Thank you!">
        Your payment is being processed. Your enrollment will be updated once it is complete.
      </Alert>
    )
  }
  return (
    <Alert severity="success" label="Success!">
      You&apos;re enrolled in &ldquo;<strong>{PRODUCT.name}</strong>&rdquo;. It has been added to My Learning.
      We&apos;ve emailed your receipt to {summary.email}.{" "}
      <AlertLink href={`/receipt?mode=${mode}&session_id=${encodeURIComponent(sessionId)}`}>View receipt</AlertLink>
    </Alert>
  )
}

export default function DashboardPage({ sessionId, modeKey }: { sessionId?: string; modeKey?: ModeKey }) {
  const { state } = usePlayground()
  const mode = modeInfo(modeKey)

  return (
    <Layout>
      <Nav aria-label="Dashboard">
        <ul>
          {TABS.map(({ label, icon: Icon, current }) => (
            <li key={label} aria-current={current ? "page" : undefined}>
              <Icon size={20} aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </Nav>
      <div>
        <Title>Your MIT Learning Journey</Title>
        <Subtitle>A customized course list based on your preferences.</Subtitle>
        <AlertSlot>{sessionId && <RedirectAlert sessionId={sessionId} mode={mode.key} />}</AlertSlot>
        <SectionTitle>My Learning</SectionTitle>
        {state.enrolled ? (
          <Enrollment>
            <img src={PRODUCT.imagePath} alt="" />
            <div>
              <small>{PRODUCT.kind}</small>
              <strong>{PRODUCT.name}</strong>
              <small>Enrolled · Starts {PRODUCT.starts}</small>
            </div>
          </Enrollment>
        ) : (
          <Muted>You aren&apos;t enrolled in anything yet.</Muted>
        )}
      </div>
    </Layout>
  )
}
