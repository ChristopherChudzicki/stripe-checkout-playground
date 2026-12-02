# Stripe checkout playground

One cart, paid four ways, to show what each Stripe Checkout Session `ui_mode` lets us design. Every mode uses the same flow, **Cart → Address → Payment**, then returns the learner to Learn's dashboard (or, with a toggle, a Payment complete step), and differs only where Stripe forces it. Sessions carry the fields MITx Online sends Stripe (one inline price with the discount already applied, inclusive tax, `client_reference_id`, `customer_email`, cards only), so behavior here should carry over to MITx Online. Built like MIT Learn: Next.js app router with thin `page.tsx` files, client components, and `@mitodl/smoot-design`.

## The flow

- **Cart** (`/?mode=…`): the program card, the order summary, and a discount code.
- **Address** (`/address?mode=…`): the learner's legal name and address for the export-control check, filled in when their profile has them. Continuing runs the check, then goes to payment.
- **Payment** (`/checkout?mode=…`): Stripe's part. Hosted has no page of ours here; the Address step redirects to Stripe's page, whose back arrow returns to Address.
- **One page** (`/one-page?mode=…`, "One page" in the sidebar): Cart, Address and Payment stacked on one scrolling page, beside a sticky order summary with the discount code. The address works the same in every mode: an address on file shows as a one-line summary with an Edit button, and an empty one as the form. Saving runs the export check and collapses the form to the summary; Cancel puts the saved address back. Payment shows only while the address is a summary, so editing hides it. Stripe's UI stays mounted while hidden, so a card typed into Form or Elements survives an edit. Form and Elements run the check again at Pay, before `confirm()`. Hosted and embedded charge on Stripe's own Pay button, so an address from the profile that hasn't been checked on this page gets checked when the learner clicks "Continue to payment", before anything of Stripe's loads. In hosted mode the Payment section holds a button that redirects to Stripe's page, whose back arrow returns to it. Changing the discount after payment opens creates a new session at the new price.
- **Tabs** (`/tabs?mode=…`, "Tabs" in the sidebar): Cart, Address and Payment as tabs beside the panel and the order summary, in a row above the panel on narrow screens. Payment unlocks once the address passes the export check, in every mode, and editing the address locks it again.
- **After payment**, Stripe returns the learner to one of two pages, chosen in the sidebar:
  - **Dashboard** (`/dashboard?mode=…&session_id=…`, the default): a stand-in for Learn's dashboard home with a smoot `Alert` under the header, like Learn's redirect alert, saying the learner is enrolled and the receipt was emailed, with a link to a receipt page (`/receipt?…`).
  - **Payment complete** (`/complete?mode=…&session_id=…`): a confirmation step with "View receipt" and "Go to dashboard".

A collapsible "Playground settings" sidebar, outside the Learn page, picks the mode, the layout (a page per step, or one page), where the learner lands after paying, whether the address is on file, whether the export check passes, and whether to outline what Stripe draws, and has a "Start over" button. Switching modes keeps you on the same step where the new mode has it; switching the landing page on a confirmation page shows the same session on the other one.

Steps already done link back while the order is open. State (basket, address, settings) lives in `sessionStorage`, so it survives the round trip through Stripe's hosted page.

## Where the modes differ, and why

MIT Open Learning's Stripe account is run by MIT IS&T, not Open Learning. All four modes work on it; MITx Online uses `hosted_page`. The other three run Stripe's UI on our page, so they need a publishable key (MITOL's is on its way from IS&T) and may bring more PCI work. This playground runs on a separate test sandbox.

| Mode | Payment step |
|---|---|
| Hosted (`hosted_page`) | Stripe's page; its back arrow goes to `cancel_url` (Address) |
| Form (`form`) | Stripe's form and Pay button in an iframe; our page and summary |
| Elements (`elements`) | Stripe's card field in an iframe; our page, summary and Pay button |
| Embedded (`embedded_page`) | Stripe's whole checkout, with its own summary, in an iframe |

The sidebar marks embedded "not recommended": it repeats our order summary and email field, and it charges on its own Pay button.

With a page per step, every mode runs the export check when the learner leaves the Address step. Hosted and embedded have no hook between the learner's click and the charge, so that is their last chance. Form and Elements charge only when our code calls `confirm()`, so the one-page layout checks there instead. If that check fails in Form, the form stays locked (see Findings), so the learner gets a new session and re-enters the card; Elements just shows the error.

Discount codes go in on the Cart in every mode: hosted and embedded can't change a session's price after it loads. Form and Elements could (`runServerUpdate` plus a server-side `sessions.update`), untested here.

## Findings

- **Form locks after a stopped payment.** Once Stripe's form emits `confirm`, it stays locked (greyed fields, a Pay button that does nothing) until `confirm()` is called. Remounting `CheckoutForm` doesn't unlock it; a new session does, and the learner re-enters the card.
- **MITx Online's discount endpoint doesn't say when a code loses.** It returns 404 for an unknown code, but a valid code that doesn't beat the current discount comes back 200 with the basket unchanged, so the client has to compare before and after.
- **Link shows up on card-only sessions unless the session turns it off.** It adds Bank and Klarna rows (hosted, embedded) and a "Save my information" box (form). The session's `wallet_options: { link: { display: "never" } }` removes it from all four modes; the Payment Element's `wallets: { link: "never" }` does the same for Elements. Apple Pay still shows, since it pays by card.
- A Stripe field mounted under `display: none` never renders; hide inactive content with `visibility: hidden` instead.
- If our own form feeds Stripe the billing address (`updateBillingAddress()`), the Payment Element needs `fields.billingDetails: { name: "never", address: "never" }`, or `confirm()` throws an `IntegrationError`. The playground doesn't do this: the compliance address isn't the card's address, so Stripe collects the card's ZIP itself.

## Run it

1. In the Stripe dashboard (test mode), copy the publishable key (`pk_test_...`) and create a restricted key (`rk_test_...`) with **Checkout Sessions: Write**, or use the full `sk_test_...` key.
2. `cp .env.example .env` and fill in both keys.
3. `npm install && npm run dev`, then open http://localhost:4242.
4. Pay with `4242 4242 4242 4242`, any future expiry, any CVC. Discount codes: `LEVELUP` (25%), `WELCOME10` (10%, loses to the automatic 15%).

The secret key stays on the server; the browser gets only the publishable key, which Stripe designs to be public. The app refuses live keys.

## Deploying

Any Next.js host works; on Vercel, set `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` in the project's environment variables. Every response carries `X-Robots-Tag: noindex, nofollow` (`next.config.ts`) and every page a matching robots meta tag, so search engines that find the URL won't index it. `.npmrc` sets `legacy-peer-deps` because `@mui/lab` 7 exists only as prereleases, which npm won't match against smoot-design's `^7.0.0` peer range.

## License

BSD 3-Clause; see `LICENSE`. `public/images/default_resource.jpg` is MIT Learn's default resource image, from [mitodl/mit-learn](https://github.com/mitodl/mit-learn) (also BSD 3-Clause, © MIT Office of Digital Learning).

## Stripe versions

`@stripe/stripe-js` loads Stripe.js release `endive`, and `stripe@23` pins API version `2026-11-18.endive`. Keep the two on the same release name when upgrading. That API version takes `allowed_payment_method_types` on Checkout Sessions, not `payment_method_types`.
