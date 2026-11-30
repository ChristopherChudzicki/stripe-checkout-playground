"use client"

import React from "react"
import { SelectField, TextField, styled } from "@mitodl/smoot-design"
import MenuItem from "@mui/material/MenuItem"
import { COUNTRIES, detailsErrors, needsState, updatePlayground, type Details } from "@/lib/playground"

/** Six columns, so a row holds two halves or three thirds. */
const Grid = styled.div(({ theme }) => ({
  display: "grid",
  gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
  gap: "16px",
  "& .full": { gridColumn: "span 6" },
  "& .half": { gridColumn: "span 3" },
  "& .third": { gridColumn: "span 2" },
  [theme.breakpoints.down("sm")]: {
    gridTemplateColumns: "minmax(0, 1fr)",
    "& .full, & .half, & .third": { gridColumn: "auto" },
  },
}))

/**
 * The learner's legal name and address, which MITx Online's export check
 * needs before anyone enrolls. They are the learner's, not the card's: Stripe
 * collects the card's billing details itself at payment.
 */
export function AddressFields({ details, showErrors }: { details: Details; showErrors: boolean }) {
  const errors = showErrors ? detailsErrors(details) : {}
  const set = (key: keyof Details) => (e: { target: { value: unknown } }) =>
    updatePlayground((s) => ({ details: { ...s.details, [key]: String(e.target.value) } }))
  const withState = needsState(details.country)
  const field = (key: keyof Details, label: string, width: "full" | "half" | "third", required = true) => (
    <div className={width}>
      <TextField
        name={key}
        label={label}
        value={details[key]}
        onChange={set(key)}
        errorText={errors[key]}
        error={!!errors[key]}
        required={required}
        fullWidth
      />
    </div>
  )

  return (
    <Grid>
      {field("firstName", "Legal first name", "half")}
      {field("lastName", "Legal last name", "half")}
      <div className="full">
        <SelectField
          name="country"
          label="Country"
          value={details.country}
          onChange={set("country")}
          errorText={errors.country}
          error={!!errors.country}
          required
          fullWidth
          displayEmpty
        >
          <MenuItem value="" disabled>
            Choose a country
          </MenuItem>
          {COUNTRIES.map(([code, name]) => (
            <MenuItem key={code} value={code}>
              {name}
            </MenuItem>
          ))}
        </SelectField>
      </div>
      {field("line1", "Street address", "full")}
      {field("line2", "Apt, suite, unit (optional)", "full", false)}
      {field("city", "City", withState ? "third" : "half")}
      {withState && field("state", "State / province", "third")}
      {field("postal_code", "ZIP / postal code", withState ? "third" : "half")}
    </Grid>
  )
}
