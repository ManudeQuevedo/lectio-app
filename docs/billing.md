# Billing

Off during the beta: without the variables below, `/api/billing/*` answers 404 and nothing is charged.

## Rules (lib/billing.js)

- Beta user: account created before the launch date. Free for 6 months from sign-up, and never charged before launch.
- Beta price MXN $79 a month, kept while subscribed. After a subscription ends, the next one is $99.
- Everyone else: $99 a month, no free months.
- A lapsed account can still read and export its data. `canWrite` is false, but the app does not enforce it yet.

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
