"use client"

import React from "react"
import { styled } from "@mitodl/smoot-design"
import { Heading, Muted } from "@/components/ui"

const WhyButton = styled.button(({ theme }) => ({
  ...theme.typography.body3,
  color: theme.custom.colors.red,
  background: "none",
  border: "none",
  padding: 0,
  cursor: "pointer",
  "&:hover": { textDecoration: "underline" },
}))

/** "Your address", and why MIT needs it, above the address fields. */
export function AddressIntro({ as, id }: { as?: "h1" | "h2"; id?: string }) {
  const [whyOpen, setWhyOpen] = React.useState(false)
  return (
    <>
      <Heading as={as} id={id} style={{ marginBottom: 4 }}>
        Your address
      </Heading>
      <Muted style={{ margin: "0 0 24px" }}>
        Required to enroll.{" "}
        <WhyButton type="button" aria-expanded={whyOpen} aria-controls="address-why" onClick={() => setWhyOpen((o) => !o)}>
          Why?
        </WhyButton>
      </Muted>
      {whyOpen && (
        <Muted id="address-why" style={{ margin: "-16px 0 24px" }}>
          U.S. export regulations require MIT to check who enrolls, using your legal name and address. They
          aren&apos;t used for billing; you&apos;ll give your card&apos;s billing details at payment.
        </Muted>
      )}
    </>
  )
}
