"use client"

import React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@mitodl/smoot-design"
import { PRODUCT, priceBasket } from "@/lib/cart"
import { modeInfo, type ModeKey } from "@/lib/modes"
import { updatePlayground, usePlayground } from "@/lib/playground"
import { Card, CheckoutSteps, Columns, Heading, OrderSummary } from "@/components/ui"
import { ProductCard } from "@/components/cart/ProductCard"
import { DiscountCodeField } from "@/components/cart/DiscountCodeField"

export default function CartPage({ modeKey }: { modeKey: ModeKey | undefined }) {
  const mode = modeInfo(modeKey)
  const router = useRouter()
  const { state, hydrated } = usePlayground()
  const basket = priceBasket(state)

  return (
    <>
      <CheckoutSteps current="cart" mode={mode} />
      <Columns>
        <Card>
          <Heading>Your cart</Heading>
          {basket.product ? (
            <ProductCard product={basket.product} onRemove={() => updatePlayground({ inCart: false })} />
          ) : (
            <>
              <p style={{ marginTop: 0 }}>Your cart is empty.</p>
              <Button variant="secondary" size="small" onClick={() => updatePlayground({ inCart: true })}>
                Put {PRODUCT.name} back
              </Button>
            </>
          )}
        </Card>
        <OrderSummary basket={basket} itemLabel="Program price">
          {basket.product && <DiscountCodeField current={state.discountCode} />}
          <Button
            variant="primary"
            onClick={() => router.push(`/address?mode=${mode.key}`)}
            disabled={!hydrated || !basket.product}
            style={{ width: "100%", marginTop: 24 }}
          >
            Continue to address
          </Button>
        </OrderSummary>
      </Columns>
    </>
  )
}
