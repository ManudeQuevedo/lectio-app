# Billing

Off during the beta: without the variables below, `/api/billing/*` answers 404 and nothing is charged.

## Rules (lib/billing.js)

- Beta user: account created before the launch date. Free for 6 months from sign-up, and never charged before launch.
| Monthly, MXN | Web (Stripe) | iPhone (Apple) |
| --- | --- | --- |
| Beta user | $79 | $99 |
| Regular | $99 | $129 |

- The beta price is kept while subscribed. After a subscription ends, the next one is regular.
- Accounts created after launch have no free months.
- A lapsed account can still read and export its data. `canWrite` is false, but the app does not enforce it yet.

## One subscription per account

- Web and iPhone read the same `lectio_subscriptions` row. Whoever has `entitlement().canWrite` sees no paywall.
- Web checkout answers 409 if a subscription is open, from either provider.
- The iPhone app must read the account's entitlement before showing any buy button: the server cannot stop an Apple purchase.
- Manage or cancel where it was bought. The web must send Apple subscribers to their Apple settings.
- Apple allows access to a subscription bought on the web if the same subscription is also sold in the app (guideline 3.1.3(b)). Outside the US storefront the app must not point people to the web checkout.
- Free months are granted by the server, so they need no Apple trial offer.

## Ready

Rules, `lectio_subscriptions` table, Stripe checkout, portal and webhook routes, cancellation before account deletion.

## To activate

1. Apply `supabase/migrations/20261224220000_subscriptions.sql`.
2. In Stripe, create two monthly MXN prices (79 and 99) and turn on the customer portal.
3. Add a webhook to `/api/billing/webhook` for `customer.subscription.created`, `.updated` and `.deleted`.
4. Test the whole flow with Stripe test keys. It has only been unit tested, never run against Stripe.
5. Build the screen: subscribe and manage buttons in Settings calling `/api/billing/checkout` and `/portal` with the session token.
6. Decide what a lapsed account cannot do, and enforce `entitlement().canWrite`.
7. Update the privacy notice (Stripe as provider), the terms and the FAQ.
8. Set the variables in `.env.example`.

## iOS

Digital subscriptions need Apple In-App Purchase (StoreKit), not Apple Pay. The table accepts `provider='apple'`.
Still missing: the products in App Store Connect, the StoreKit screen and verification of App Store Server Notifications.
