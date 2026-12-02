"use client"

import React from "react"
import type { Landing, Layout } from "./modes"

/** The learner's legal name and address: what MITx Online's export check needs. */
export type Details = {
  firstName: string
  lastName: string
  line1: string
  line2: string
  city: string
  state: string
  postal_code: string
  country: string
}

export const PROFILE_DETAILS: Details = {
  firstName: "Test",
  lastName: "Learner",
  line1: "77 Massachusetts Ave",
  line2: "",
  city: "Cambridge",
  state: "MA",
  postal_code: "02139",
  country: "US",
}

export const EMPTY_DETAILS: Details = {
  firstName: "",
  lastName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "",
}

export const COUNTRIES: [string, string][] = [
  ["US", "United States"],
  ["CA", "Canada"],
  ["GB", "United Kingdom"],
  ["IN", "India"],
  ["DE", "Germany"],
  ["BR", "Brazil"],
  ["NG", "Nigeria"],
  ["CN", "China"],
]

export const needsState = (country: string) => country === "US" || country === "CA"

export function detailsErrors(d: Details): Partial<Record<keyof Details, string>> {
  const errors: Partial<Record<keyof Details, string>> = {}
  if (!d.firstName.trim()) errors.firstName = "Enter your legal first name."
  if (!d.lastName.trim()) errors.lastName = "Enter your legal last name."
  if (!d.country) errors.country = "Choose a country."
  if (!d.line1.trim()) errors.line1 = "Enter a street address."
  if (!d.city.trim()) errors.city = "Enter a city."
  if (needsState(d.country) && !d.state.trim()) errors.state = "Enter a state or province."
  if (!d.postal_code.trim()) errors.postal_code = "Enter a postal code."
  return errors
}

export const detailsComplete = (d: Details) => Object.keys(detailsErrors(d)).length === 0

/** Compares details by value, ignoring surrounding whitespace the check wouldn't see. */
export const detailsKey = (d: Details) =>
  JSON.stringify(Object.entries(d).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, v.trim()]))

/**
 * Everything the playground remembers between pages: the basket, the
 * learner's details, and the demo settings. Kept in sessionStorage so the
 * hosted page's round trip through Stripe keeps it.
 */
export type PlaygroundState = {
  inCart: boolean
  discountCode: string | null
  /** Whether the learner's profile already holds complete details. */
  addressOnFile: boolean
  details: Details
  exportCheck: "pass" | "fail"
  /** A page per step, or every step stacked on one page. */
  layout: Layout
  /**
   * The details the export check last passed for, as `detailsKey` writes
   * them. The one-page layout unlocks Payment only while they still match.
   */
  checkedDetails: string | null
  /** Where Stripe sends the learner after paying. */
  landing: Landing
  /** Set once a paid session reaches the dashboard, so My Learning lists the program. */
  enrolled: boolean
  branding: boolean
  outline: boolean
  sidebarOpen: boolean
}

const DEFAULTS: PlaygroundState = {
  inCart: true,
  discountCode: null,
  addressOnFile: true,
  details: PROFILE_DETAILS,
  exportCheck: "pass",
  layout: "pages",
  checkedDetails: null,
  landing: "dashboard",
  enrolled: false,
  branding: true,
  outline: true,
  sidebarOpen: true,
}

// Bump the suffix when the stored shape changes, so old tabs don't load stale fields.
const KEY = "stripe-playground-state-v2"
const listeners = new Set<() => void>()
let cache: PlaygroundState | undefined

function read(): PlaygroundState {
  if (cache) return cache
  try {
    const raw = window.sessionStorage.getItem(KEY)
    cache = raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS
  } catch {
    cache = DEFAULTS
  }
  return cache!
}

export function updatePlayground(
  patch: Partial<PlaygroundState> | ((s: PlaygroundState) => Partial<PlaygroundState>),
) {
  const prev = read()
  cache = { ...prev, ...(typeof patch === "function" ? patch(prev) : patch) }
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    // Storage can be unavailable (private windows); the state still lives in memory.
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const noSubscribe = () => () => {}

/**
 * The playground state, plus whether it has been read from storage yet. On
 * the server and during hydration the state is the defaults, so anything that
 * acts on it (creating a session, redirecting) waits for `hydrated`.
 */
export function usePlayground() {
  const state = React.useSyncExternalStore(subscribe, read, () => DEFAULTS)
  const hydrated = React.useSyncExternalStore(noSubscribe, () => true, () => false)
  return { state, hydrated }
}
