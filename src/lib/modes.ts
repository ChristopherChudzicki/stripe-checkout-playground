export const UI_MODES = ["hosted_page", "embedded_page", "form", "elements"] as const
export type UiMode = (typeof UI_MODES)[number]

export type ModeKey = "hosted" | "embedded" | "form" | "elements"

/**
 * How the sidebar groups the modes for MITOL: hosted works today; the rest run
 * Stripe's UI on our page, so they need a publishable key (MITOL doesn't have
 * one yet) and may bring more PCI work.
 */
export type ModeGroup = "ready" | "needsKey" | "notRecommended"

export type ModeInfo = {
  key: ModeKey
  uiMode: UiMode
  label: string
  blurb: string
  group: ModeGroup
  /**
   * Whether our code runs between the learner's click on Pay and the charge,
   * so a check can still stop the payment there. Form and Elements charge
   * only when we call `confirm()`; hosted and embedded charge on Stripe's
   * Pay button.
   */
  hookBeforeCharge: boolean
}

/** In the order the sidebar lists them. */
export const MODES: ModeInfo[] = [
  {
    key: "hosted",
    uiMode: "hosted_page",
    label: "Hosted page",
    blurb: "Redirect to Stripe's page. What MITx Online does today.",
    group: "ready",
    hookBeforeCharge: false,
  },
  {
    key: "form",
    uiMode: "form",
    label: "Form",
    blurb: "Stripe's payment form and Pay button in an iframe; our page around it.",
    group: "needsKey",
    hookBeforeCharge: true,
  },
  {
    key: "elements",
    uiMode: "elements",
    label: "Elements",
    blurb: "Only the card field is Stripe's, in an iframe; our page and Pay button.",
    group: "needsKey",
    hookBeforeCharge: true,
  },
  {
    key: "embedded",
    uiMode: "embedded_page",
    label: "Embedded page",
    blurb:
      "Stripe's whole checkout in an iframe on our page. Draws its own order summary and charges on its own Pay button.",
    group: "notRecommended",
    hookBeforeCharge: false,
  },
]

export const DEFAULT_MODE: ModeKey = "hosted"

export function modeInfo(key: string | undefined | null): ModeInfo {
  return MODES.find((m) => m.key === key) ?? MODES.find((m) => m.key === DEFAULT_MODE)!
}

export function modeForUiMode(uiMode: string | null | undefined): ModeInfo | undefined {
  return MODES.find((m) => m.uiMode === uiMode)
}

/** Where the learner lands after paying: our own confirmation page, or Learn's dashboard with an alert. */
export const LANDINGS = ["dashboard", "complete"] as const
export type Landing = (typeof LANDINGS)[number]

/**
 * The page a finished checkout returns to. The server passes Stripe's
 * `{CHECKOUT_SESSION_ID}` template, which Stripe fills in on redirect.
 */
export const returnPath = (landing: Landing, mode: ModeKey, sessionId: string) =>
  `/${landing}?mode=${mode}&session_id=${sessionId}`

/** How the Learn side of checkout is laid out: a page per step, or every step stacked on one page. */
export const LAYOUTS = ["pages", "onePage", "tabs"] as const
export type Layout = (typeof LAYOUTS)[number]

/** Where the learner starts checkout in each layout. */
export const LAYOUT_PATHS: Record<Layout, string> = { pages: "/", onePage: "/one-page", tabs: "/tabs" }
export const cartPath = (layout: Layout, mode: ModeKey) => `${LAYOUT_PATHS[layout]}?mode=${mode}`
