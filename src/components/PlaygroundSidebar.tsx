"use client"

import React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { styled } from "@mitodl/smoot-design"
import { RiArrowLeftSLine, RiSettings3Line } from "@remixicon/react"
import {
  MODES,
  cartPath,
  modeInfo,
  returnPath,
  type Landing,
  type Layout,
  type ModeGroup,
  type ModeKey,
} from "@/lib/modes"
import { EMPTY_DETAILS, PROFILE_DETAILS, updatePlayground, usePlayground } from "@/lib/playground"

const STRIPE_PURPLE = "#635bff"

const Aside = styled.aside<{ open: boolean }>(({ theme, open }) => ({
  ...theme.typography.body3,
  flex: `0 0 ${open ? 300 : 48}px`,
  position: "sticky",
  top: 0,
  alignSelf: "flex-start",
  height: "100vh",
  overflowY: "auto",
  boxSizing: "border-box",
  padding: open ? "20px" : "12px 0",
  backgroundColor: "#f7f7ff",
  borderRight: `2px dashed ${STRIPE_PURPLE}`,
  "& code": { fontSize: "0.9em" },
  [theme.breakpoints.down("md")]: {
    flex: "none",
    position: "static",
    height: "auto",
    padding: open ? "16px" : "8px 16px",
    borderRight: "none",
    borderBottom: `2px dashed ${STRIPE_PURPLE}`,
  },
}))

const TitleRow = styled.div(({ theme }) => ({
  ...theme.typography.subtitle2,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  color: STRIPE_PURPLE,
  marginBottom: "4px",
}))

const IconButton = styled.button({
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  background: "none",
  border: "none",
  padding: 0,
  color: STRIPE_PURPLE,
  cursor: "pointer",
  font: "inherit",
})

const SidebarButton = styled.button(({ theme }) => ({
  ...theme.typography.body3,
  border: `1px solid ${STRIPE_PURPLE}`,
  borderRadius: "4px",
  background: theme.custom.colors.white,
  color: STRIPE_PURPLE,
  padding: "4px 10px",
  cursor: "pointer",
  "&:hover": { background: "#eeedff" },
}))

/** The collapsed sidebar: one button, its label written vertically on wide screens. */
const Rail = styled(IconButton)(({ theme }) => ({
  ...theme.typography.subtitle3,
  flexDirection: "column",
  width: "100%",
  "& span": { writingMode: "vertical-rl" },
  [theme.breakpoints.down("md")]: {
    flexDirection: "row",
    width: "auto",
    "& span": { writingMode: "horizontal-tb" },
  },
}))

const Group = styled.fieldset(({ theme }) => ({
  border: "none",
  margin: "20px 0 0",
  padding: 0,
  "& legend": { ...theme.typography.subtitle3, padding: 0, marginBottom: "6px" },
  "& label": { display: "flex", gap: "8px", alignItems: "baseline", padding: "3px 0", cursor: "pointer" },
  "& small": { display: "block", color: theme.custom.colors.silverGrayDark },
}))

const SubGroup = styled.div(({ theme }) => ({
  ...theme.typography.subtitle4,
  color: theme.custom.colors.silverGrayDark,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  margin: "12px 0 4px",
  paddingTop: "10px",
  borderTop: `1px solid ${theme.custom.colors.lightGray2}`,
  "&:first-of-type": { borderTop: "none", paddingTop: 0, marginTop: "4px" },
}))

const Note = styled.small(({ theme }) => ({
  display: "block",
  color: theme.custom.colors.silverGrayDark,
  marginBottom: "4px",
}))

/** A radio group; a choice with a `heading` starts a new sub-group under a divider. */
function Radios<T extends string>({
  legend,
  note,
  name,
  value,
  choices,
  onChange,
}: {
  legend: string
  note?: React.ReactNode
  name: string
  value: T
  choices: { value: T; label: React.ReactNode; heading?: string }[]
  onChange: (v: T) => void
}) {
  return (
    <Group>
      <legend>{legend}</legend>
      {note && <Note>{note}</Note>}
      {choices.map((c) => (
        <React.Fragment key={c.value}>
          {c.heading && <SubGroup>{c.heading}</SubGroup>}
          <label>
            <input type="radio" name={name} checked={value === c.value} onChange={() => onChange(c.value)} />
            <span>{c.label}</span>
          </label>
        </React.Fragment>
      ))}
    </Group>
  )
}

const GROUP_HEADINGS: Record<ModeGroup, string> = {
  ready: "Ready now",
  needsKey: "May have increased PCI requirements and needs publishable key from IS&T",
  notRecommended: "Not recommended",
}

/**
 * Controls for the playground itself, kept out of the checkout design. The
 * mode comes from the URL, so every page (including the receipt) can show it.
 */
function Sidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const mode = modeInfo(searchParams.get("mode"))
  const { state, hydrated } = usePlayground()
  const open = state.sidebarOpen

  // The checkout pages say which layout they are, so "Start over" from the
  // dashboard or receipt returns to the layout the learner last used.
  const pageLayout: Layout | undefined =
    pathname === "/one-page"
      ? "onePage"
      : pathname === "/tabs"
        ? "tabs"
        : ["/", "/address", "/checkout"].includes(pathname)
          ? "pages"
          : undefined
  React.useEffect(() => {
    if (hydrated && pageLayout && pageLayout !== state.layout) updatePlayground({ layout: pageLayout })
  }, [hydrated, pageLayout, state.layout])

  const switchMode = (key: ModeKey) => {
    // Stay on the same step where the new mode has it. Hosted has no Payment
    // page of ours, so it goes back to Address; a finished order starts over.
    const page =
      pathname === "/one-page" || pathname === "/tabs"
        ? pathname
        : pathname === "/address" || (pathname === "/checkout" && key === "hosted")
          ? "/address"
          : pathname === "/checkout"
            ? "/checkout"
            : cartPath(state.layout, key).split("?")[0]
    router.push(`${page}?mode=${key}`, { scroll: false })
  }

  const switchLayout = (layout: Layout) => {
    updatePlayground({ layout })
    router.push(cartPath(layout, mode.key), { scroll: false })
  }

  const switchLanding = (landing: Landing) => {
    updatePlayground({ landing })
    // On a confirmation page, show the same session on the other one.
    const sessionId = searchParams.get("session_id")
    if ((pathname === "/complete" || pathname === "/dashboard") && sessionId) {
      router.replace(returnPath(landing, mode.key, encodeURIComponent(sessionId)), { scroll: false })
    }
  }

  const startOver = () => {
    updatePlayground((s) => ({
      inCart: true,
      discountCode: null,
      enrolled: false,
      details: s.addressOnFile ? s.details : EMPTY_DETAILS,
      checkedDetails: null,
    }))
    router.push(cartPath(state.layout, mode.key))
  }

  if (!open) {
    return (
      <Aside open={false}>
        <Rail type="button" onClick={() => updatePlayground({ sidebarOpen: true })} aria-label="Show playground settings">
          <RiSettings3Line size={20} />
          <span>Playground settings</span>
        </Rail>
      </Aside>
    )
  }

  return (
    <Aside open aria-label="Playground settings">
      <TitleRow>
        <span>Playground settings</span>
        <IconButton type="button" onClick={() => updatePlayground({ sidebarOpen: false })} aria-label="Hide playground settings">
          <RiArrowLeftSLine size={20} />
        </IconButton>
      </TitleRow>
      <small style={{ color: "#6f7175" }}>Not part of the design.</small>
      <div style={{ marginTop: 12 }}>
        <SidebarButton type="button" onClick={startOver}>
          Start over
        </SidebarButton>
      </div>
      <Radios
        legend="Stripe integration (ui_mode)"
        note={
          <>
            All four work on MITOL&apos;s Stripe account, which MIT IS&amp;T runs. This playground
            uses a separate sandbox.
          </>
        }
        name="mode"
        value={mode.key}
        choices={MODES.map((m, i) => ({
          value: m.key,
          heading:
            i === 0 || m.group !== MODES[i - 1].group ? GROUP_HEADINGS[m.group] : undefined,
          label: (
            <>
              <strong>{m.label}</strong> <code>{m.uiMode}</code>
              <small>{m.blurb}</small>
            </>
          ),
        }))}
        onChange={switchMode}
      />
      <Radios
        legend="Checkout layout"
        name="layout"
        value={state.layout}
        choices={[
          {
            value: "pages",
            label: (
              <>
                A page per step<small>Cart, Address and Payment are separate pages.</small>
              </>
            ),
          },
          {
            value: "onePage",
            label: (
              <>
                One page
                <small>
                  All three on one scrolling page. A saved address shows as a summary; editing it hides
                  payment until it&apos;s saved and checked again.
                </small>
              </>
            ),
          },
          {
            value: "tabs",
            label: (
              <>
                Tabs
                <small>
                  Cart, Address and Payment as tabs on one page. Payment unlocks once the address passes
                  the check.
                </small>
              </>
            ),
          },
        ]}
        onChange={switchLayout}
      />
      <Radios
        legend="After payment"
        note={
          <>
            Where Stripe returns the learner (<code>success_url</code> / <code>return_url</code>).
          </>
        }
        name="landing"
        value={state.landing}
        choices={[
          {
            value: "dashboard",
            label: (
              <>
                Learn dashboard<small>With an alert at the top that links to the receipt.</small>
              </>
            ),
          },
          {
            value: "complete",
            label: (
              <>
                Payment complete page<small>A confirmation step in the checkout.</small>
              </>
            ),
          },
        ]}
        onChange={switchLanding}
      />
      <Radios
        legend="Learner's address"
        name="address"
        value={state.addressOnFile ? "onFile" : "missing"}
        choices={[
          {
            value: "onFile",
            label: (
              <>
                On file in their profile<small>The Address step arrives filled in.</small>
              </>
            ),
          },
          {
            value: "missing",
            label: (
              <>
                Missing<small>The Address step arrives empty.</small>
              </>
            ),
          },
        ]}
        onChange={(v) =>
          updatePlayground(
            v === "onFile"
              ? { addressOnFile: true, details: PROFILE_DETAILS }
              : { addressOnFile: false, details: EMPTY_DETAILS },
          )
        }
      />
      <Radios
        legend="Export-control check"
        name="export"
        value={state.exportCheck}
        choices={[
          { value: "pass", label: "Passes" },
          { value: "fail", label: "Fails" },
        ]}
        onChange={(v) => updatePlayground({ exportCheck: v })}
      />
      <Group>
        <legend>Display</legend>
        <label>
          <input
            type="checkbox"
            checked={state.outline}
            onChange={(e) => updatePlayground({ outline: e.target.checked })}
          />
          <span>Outline what Stripe draws</span>
        </label>
        {mode.key === "hosted" && (
          <label>
            <input
              type="checkbox"
              checked={state.branding}
              onChange={(e) => updatePlayground({ branding: e.target.checked })}
            />
            <span>
              Brand Stripe&apos;s page (<code>branding_settings</code>)
            </span>
          </label>
        )}
      </Group>
      <Group>
        <legend>Discount codes</legend>
        <small>
          <code>LEVELUP</code> (25%), <code>WELCOME10</code> (10%, loses to the 15% promotion);
          anything else is invalid.
        </small>
      </Group>
    </Aside>
  )
}

export function PlaygroundSidebar() {
  return (
    <React.Suspense fallback={null}>
      <Sidebar />
    </React.Suspense>
  )
}
