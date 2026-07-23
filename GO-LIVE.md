# Mahika Jewellery — Go Live

Everything the owner needs to take the store from "verified locally" to "live".
Steps are ordered; nothing later depends on something you skipped.

---

## Status at a glance

| Area | State |
|---|---|
| Supabase Postgres (18 tables, RLS, grants) | ✅ live and verified |
| Supabase Storage (`media` bucket, public read) | ✅ upload + public fetch verified |
| Supabase Auth — Email/Password | ✅ verified end-to-end |
| Supabase Auth — Google | ✅ provider enabled (browser consent not machine-testable) |
| Admin gating (one email only) | ✅ verified: customer gets 307, admin API gets 403 |
| Catalogue, dynamic filters, search, PDP, cart | ✅ verified against Postgres |
| Checkout, split shipments, stock, inventory log | ✅ verified end-to-end |
| Emails (Resend) | ⚠️ sends work, **but no verified domain** — see step 2 |
| Payments | ⏳ mock mode until Cashfree keys arrive |
| Shipping | ⏳ flat-rate until Shiprocket keys arrive |

---

## 1. Set production environment variables

In Vercel → Project → Settings → Environment Variables, add every key from
`.env.example`. The ones that **must** change from their local values:

```
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
AUTH_SECRET=<openssl rand -hex 32>       # REQUIRED in production
```

`AUTH_SECRET` signs the session cookie. If it is unset the app refuses to boot
in production, deliberately — an unsigned session cookie is a forgeable one.

Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only. It bypasses RLS, so it must
never be given a `NEXT_PUBLIC_` prefix.

---

## 2. Verify a sending domain in Resend  ← **blocks customer email**

`EMAIL_FROM` is currently `onboarding@resend.dev`, Resend's shared test sender.
Sends succeed (verified, HTTP 200) but **Resend only delivers test-sender mail
to your own account address** — real customers will receive nothing.

1. <https://resend.com/domains> → Add Domain → enter your domain
2. Add the DNS records Resend gives you (SPF + DKIM) at your registrar
3. Wait for status **Verified**
4. Set `EMAIL_FROM="Mahika Jewellery <orders@yourdomain.com>"`

Until this is done, order confirmations, shipping updates, welcome mail and
password resets will not reach customers.

---

## 3. Supabase auth settings for your real domain

Authentication → URL Configuration:

- **Site URL**: `https://yourdomain.com`
- **Redirect URLs**: add both
  - `https://yourdomain.com/auth/callback`
  - `https://yourdomain.com/reset-password`

Google OAuth also needs the production callback registered in the Google Cloud
console (APIs & Services → Credentials → your OAuth client → Authorised
redirect URIs): `https://<your-project>.supabase.co/auth/v1/callback`.

**Decide on email confirmation.** It is currently **ON**, meaning new customers
must click a link before they can sign in, and that link is sent by Supabase's
own rate-limited (~3/hour), unbranded mailer. Two options:

- *Fast launch*: Authentication → Providers → Email → turn **Confirm email**
  off. Customers sign in immediately. The register form already handles both
  cases, so no code change is needed either way.
- *Keep it on*: Project Settings → Auth → SMTP, pointed at Resend, so
  confirmation mail is branded and not rate-limited.

---

## 4. Payments — Cashfree

The store currently runs in **mock payment mode**: checkout completes and orders
are created, but no money moves. `assertPaymentsSafe()` refuses mock mode in
production, so a live deployment cannot silently accept fake orders.

When your Cashfree keys arrive, send them over and I will wire the provider. The
integration is isolated in `src/services/payments.ts` behind `createPaymentOrder`
/ `verifyPaymentSignature`, so this is a contained change — no checkout, order,
or stock logic moves.

Until then, either keep the store in catalogue-only mode (Admin → Settings →
turn **Payments enabled** off) or hold the launch.

---

## 5. Shipping — Shiprocket

Add `SHIPROCKET_EMAIL` / `SHIPROCKET_PASSWORD`, then in the Shiprocket dashboard
create two pickup locations named **exactly**:

```
Assam
Rajasthan
```

These must match `pickupNickname` on each warehouse (Admin → Warehouses), or
booking fails. Multi-warehouse orders already split into one shipment per
warehouse — verified: a two-warehouse cart produced two shipments, each carrying
the right pickup nickname.

Set `SHIPROCKET_WEBHOOK_TOKEN` and point the Shiprocket webhook at
`https://yourdomain.com/api/webhooks/shiprocket`.

---

## 6. Rotate the exposed keys  ← **do this before launch**

The **Resend API key** and the old **Firebase service-account private key** were
both pasted into a chat transcript. Treat them as compromised:

- Resend → API Keys → revoke the current key, create a new one, update the env var
- The Firebase project is no longer used by this codebase and can be deleted
  outright, which retires that service account with it

---

## 7. Deploy

```bash
npx vercel --prod
```

Then re-run the automated gate against production credentials:

```bash
npm run verify:supabase
```

and manually confirm on the live domain: sign in with Google, sign in with
email, place a test order, and check `/admin` is unreachable from a second
account.

---

## 8. Optional — clear the demo catalogue

The 24 seeded products are placeholders using Unsplash imagery. Before real
launch, either edit them in Admin → Products or delete them and add your own.
Seed data can be re-applied at any time with `npm run seed:supabase:force`.

---

## What I could not verify for you

- **Google sign-in through a real browser.** The provider is enabled and the
  `/auth/callback` exchange is implemented and reachable, but completing
  Google's consent screen needs a human with Google credentials.
- **Real card payments.** No Cashfree keys yet.
- **Live courier rates and label generation.** No Shiprocket keys yet.
- **Deliverability to a real inbox.** Blocked on step 2.

Everything else in the table at the top was exercised against the live Supabase
project, not mocked.
