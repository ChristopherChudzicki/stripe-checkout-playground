export const UI_MODES = ["hosted_page", "embedded_page", "form", "elements"] as const
export type UiMode = (typeof UI_MODES)[number]

export type ModeKey = "hosted" | "embedded" | "form" | "elements"

export type ModeInfo = {
  key: ModeKey
  uiMode: UiMode
  label: string
  blurb: string
  /** Whether MIT Open Learning's production Stripe account (run by MIT IS&T) has this mode enabled. */
  enabledForMitol: boolean
}

export const MODES: ModeInfo[] = [
  {
    key: "hosted",
    uiMode: "hosted_page",
    label: "Hosted page",
    blurb: "Redirect to Stripe's page. What MITx Online does today.",
    enabledForMitol: true,
  },
  {
    key: "embedded",
    uiMode: "embedded_page",
    label: "Embedded page",
    blurb: "Stripe's whole checkout in an iframe on our page.",
    enabledForMitol: false,
  },
  {
    key: "form",
    uiMode: "form",
    label: "Form",
    blurb: "Stripe's payment form and Pay button in an iframe; our page around it.",
    enabledForMitol: false,
  },
  {
    key: "elements",
    uiMode: "elements",
    label: "Elements",
    blurb: "Only the card field is Stripe's, in an iframe; our page and Pay button.",
    enabledForMitol: false,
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
