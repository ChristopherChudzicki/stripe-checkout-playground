"use client"

import React from "react"
import Link from "next/link"
import { styled } from "@mitodl/smoot-design"
import type { Theme } from "@mui/material/styles"
import { money, type PricedBasket } from "@/lib/cart"
import type { ModeInfo } from "@/lib/modes"
import { RiArrowLeftLine, RiCheckLine } from "@remixicon/react"

export const Card = styled.section(({ theme }) => ({
  backgroundColor: theme.custom.colors.white,
  border: `1px solid ${theme.custom.colors.lightGray2}`,
  borderRadius: "8px",
  padding: "24px",
  boxShadow: "0 2px 4px rgba(37, 38, 43, 0.05)",
}))

export const Columns = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.6fr) minmax(0, 1fr)",
  gap: "24px",
  alignItems: "start",
  [theme.breakpoints.down("md")]: { gridTemplateColumns: "1fr" },
}))

export const Stack = styled.div({ display: "flex", flexDirection: "column", gap: "24px", minWidth: 0 })

export const Heading = styled.h1(({ theme }) => ({ ...theme.typography.h4, margin: "0 0 24px" }))
export const SectionHeading = styled.h2(({ theme }) => ({ ...theme.typography.h5, margin: "0 0 16px" }))

export const Muted = styled.p(({ theme }) => ({
  ...theme.typography.body3,
  color: theme.custom.colors.silverGrayDark,
}))

export const Actions = styled.div({
  display: "flex",
  justifyContent: "flex-end",
  gap: "12px",
  marginTop: "24px",
})

export const TextLink = styled(Link)(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.custom.colors.red,
  textDecoration: "none",
  "&:hover": { textDecoration: "underline" },
}))

export const TextButton = styled.button(({ theme }) => ({
  ...theme.typography.body2,
  color: theme.custom.colors.red,
  background: "none",
  border: "none",
  padding: 0,
  cursor: "pointer",
  "&:hover": { textDecoration: "underline" },
}))

type NoticeKind = "info" | "warn" | "error" | "ok"
const NOTICE_COLORS: Record<NoticeKind, [string, string]> = {
  info: ["#eef0ff", "#c9ccff"],
  warn: ["#fff5e5", "#f3c77a"],
  error: ["#fdecee", "#f2aab4"],
  ok: ["#e8f6f0", "#9fd8c0"],
}
export const Notice = styled.div<{ kind: NoticeKind }>(({ theme, kind }) => ({
  ...theme.typography.body2,
  backgroundColor: NOTICE_COLORS[kind][0],
  border: `1px solid ${NOTICE_COLORS[kind][1]}`,
  borderRadius: "6px",
  padding: "12px 16px",
}))

const SummaryRow = styled.div<{ variant?: "discount" | "total" }>(({ theme, variant }) => ({
  display: "flex",
  justifyContent: "space-between",
  gap: "12px",
  padding: "6px 0",
  ...(variant === "discount" && { color: theme.custom.colors.green }),
  ...(variant === "total" && {
    ...theme.typography.subtitle1,
    borderTop: `1px solid ${theme.custom.colors.lightGray2}`,
    marginTop: "8px",
    paddingTop: "14px",
  }),
}))

export function OrderSummary({
  basket,
  itemLabel,
  totalLabel = "Total",
  children,
}: {
  basket: PricedBasket
  /** Defaults to the product's name; the Cart, which shows the product beside it, says "Program price". */
  itemLabel?: string
  totalLabel?: string
  children?: React.ReactNode
}) {
  const { product, discount } = basket
  return (
    <Card as="aside">
      <SectionHeading>Order summary</SectionHeading>
      {product && (
        <SummaryRow>
          <span>{itemLabel ?? product.name}</span>
          <span>{money(basket.listCents)}</span>
        </SummaryRow>
      )}
      {discount && (
        <SummaryRow variant="discount">
          <span>
            {discount.code ? `Code ${discount.code}` : discount.label} ({discount.percent}%)
          </span>
          <span>&minus;{money(basket.discountCents)}</span>
        </SummaryRow>
      )}
      <SummaryRow variant="total">
        <span>{totalLabel}</span>
        <span>{money(basket.totalCents)}</span>
      </SummaryRow>
      {children}
    </Card>
  )
}

/** A step's "← Back to …" link. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <TextLink href={href} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
      <RiArrowLeftLine size={16} aria-hidden />
      {children}
    </TextLink>
  )
}

/** A step's footer: a back link on the left, the step's main action on the right. */
export const StepActions = styled.div({
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "16px",
  marginTop: "32px",
})

const StepList = styled.ol(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  gap: "12px",
  listStyle: "none",
  padding: 0,
  margin: "0 0 32px",
  "& > li": { display: "flex", alignItems: "center", gap: "12px", flex: "0 1 auto" },
  "& > li:not(:last-of-type)::after": {
    content: '""',
    width: "64px",
    height: "1px",
    backgroundColor: theme.custom.colors.silverGrayLight,
  },
  [theme.breakpoints.down("sm")]: {
    "& > li:not(:last-of-type)::after": { width: "16px" },
  },
}))

type StepState = "done" | "current" | "upcoming"
const stepStyles = (theme: Theme, state: StepState) => ({
  ...(state === "current" ? theme.typography.subtitle2 : theme.typography.body2),
  display: "inline-flex",
  alignItems: "center",
  gap: "8px",
  textDecoration: "none",
  color: state === "upcoming" ? theme.custom.colors.silverGrayDark : theme.custom.colors.darkGray2,
  "& .dot": {
    ...theme.typography.subtitle3,
    flex: "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "24px",
    height: "24px",
    borderRadius: "50%",
    boxSizing: "border-box" as const,
    ...(state === "upcoming"
      ? { border: `1px solid ${theme.custom.colors.silverGrayLight}`, color: theme.custom.colors.silverGrayDark }
      : { backgroundColor: theme.custom.colors.red, color: theme.custom.colors.white }),
  },
})
const StepBox = styled.span<{ state: StepState }>(({ theme, state }) => stepStyles(theme, state))
const StepLink = styled(Link)<{ state: StepState }>(({ theme, state }) => ({
  ...stepStyles(theme, state),
  "&:hover": { textDecoration: "underline" },
}))

export type StepKey = "cart" | "address" | "payment" | "complete"
const STEP_KEYS: StepKey[] = ["cart", "address", "payment", "complete"]

/**
 * Cart, Address, Payment. Earlier steps link back while the order is open;
 * once paid, every step shows done and none links.
 */
export function CheckoutSteps({ current, mode }: { current: StepKey; mode: ModeInfo }) {
  const currentIndex = STEP_KEYS.indexOf(current)
  const paid = current === "complete"
  const steps: { key: StepKey; label: string; href?: string }[] = [
    { key: "cart", label: "Cart", href: `/?mode=${mode.key}` },
    { key: "address", label: "Address", href: `/address?mode=${mode.key}` },
    { key: "payment", label: paid ? "Payment complete" : "Payment" },
  ]
  return (
    <StepList aria-label="Checkout steps">
      {steps.map((step, i) => {
        const state: StepState = i < currentIndex ? "done" : i === currentIndex ? "current" : "upcoming"
        const content = (
          <>
            <span className="dot">{state === "done" ? <RiCheckLine size={16} aria-label="Done:" /> : i + 1}</span>
            {step.label}
          </>
        )
        const linkable = state === "done" && !paid && step.href
        return (
          <li key={step.key} aria-current={state === "current" ? "step" : undefined}>
            {linkable ? (
              <StepLink href={step.href!} state={state}>
                {content}
              </StepLink>
            ) : (
              <StepBox state={state}>{content}</StepBox>
            )}
          </li>
        )
      })}
    </StepList>
  )
}
