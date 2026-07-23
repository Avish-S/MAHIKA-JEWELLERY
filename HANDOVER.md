# Mahika Jewellery — Engineering Handover

Context dump so a fresh session can continue without re-deriving anything.
Companions: `README.md` (how it works), `GO-LIVE.md` (owner launch steps),
`.env.example` (every env var), `SUPABASE-SETUP.md` (dashboard walkthrough).

---

## 0. TL;DR

- Premium jewellery storefront + full admin CMS. **Next.js 16** (App Router,
  Turbopack), React 19, Tailwind v4, TypeScript, Zod 4.
- **Backend is Supabase** (Postgres + Storage + Auth). Firebase has been removed
  entirely — no `firebase` dependency, no config files, no source references.
- Data access goes through an **adapter** (`src/services/adapters/`): `local`
  (JSON file, keyless dev) or `supabase` (production), chosen by env.
- **Live and verified** against the real Supabase project: schema, grants, RLS,
  storage, auth, checkout, split shipments, inventory logging, admin gating.
- `tsc`, `eslint`, and `next build` all pass clean.
- **Outstanding:** Cashfree keys, Shiprocket keys, a verified Resend domain.

---

## 1. Backend architecture

**One table per collection**, each `(id text pk, data jsonb, version bigint,
created_at, updated_at)`. The domain model is document-oriented (a product
carries nested images, variants, attributes), so this maps 1:1 and nothing above
the adapter changed when moving off Firestore.

18 tables: `users, products, categories, collections, filter_groups,
filter_options, orders, coupons, reviews, returns, notifications, settings,
homepage_sections, navigation, media, audit_logs, warehouses, inventory_logs`.

**Security model.** RLS enabled with **no policies**, and `anon`/`authenticated`
granted nothing. The browser can read and write nothing directly; everything goes
through the server with the service-role key, which bypasses RLS by design.
Verified: the anon key returns `401` on every table.

**Transactions.** PostgREST has no interactive transactions, so `db.transact()`
uses **optimistic concurrency**: read row + `version`, compute next, then
`UPDATE … WHERE id = ? AND version = ?`. Zero rows matched means someone else
won the race, so it re-reads and retries (up to 8 times). This is what keeps
concurrent checkouts from overselling.

> Verified under real concurrency: 20 simultaneous decrements of a stock value
> landed at exactly the expected number, with no lost updates.

---

## 2. Auth

`src/lib/config.ts` picks the mode:

- **`supabase`** — browser signs in with Supabase (email/password or Google) →
  access token → `POST /api/auth/session` → server verifies with the service-role
  client → mints **our own** HMAC-signed httpOnly cookie.
- **`local`** — scrypt password + the same signed cookie (keyless dev).

Both modes converge on the same cookie, so `getCurrentUser` has **one** code path
and costs no network call per request. This is simpler than the old Firebase
session-cookie flow it replaced.

Google uses a **redirect** (not a popup) and lands on `/auth/callback`, which
performs the same exchange. Password reset generates a Supabase recovery link via
the admin API and delivers it through the branded Resend template, landing on
`/reset-password`.

**Admin is exactly `ADMIN_EMAIL`**, derived server-side from the verified email,
never from client input. Re-checked in the admin layout, every server action, and
every admin API route via `isAdmin()`.

---

## 3. Key files

| Path | Role |
|---|---|
| `src/lib/config.ts` | mode detection, `isAdminEmail` |
| `src/lib/supabase/admin.ts` | server client (service role, `server-only`) |
| `src/lib/supabase/client.ts` | browser client (anon, auth only) |
| `src/services/adapters/supabase.ts` | the adapter, incl. optimistic-concurrency `transact` |
| `src/services/auth.ts` | sessions, roles, `signInWithAccessToken` |
| `src/services/orders.ts` | `prepareCart`, `reserveStock`, `buildShipments` |
| `src/services/shipping.ts` | `createShipmentsForOrder` (one per warehouse) |
| `src/services/inventory.ts` | `logStockChange`, `getInventoryLogs` |
| `supabase/schema.sql` | tables, indexes, RLS, grants, media bucket |
| `supabase/grants.sql` | standalone privileges (also folded into schema.sql) |
| `scripts/seed-supabase.ts` | `npm run seed:supabase[:force]` |
| `scripts/verify-supabase.ts` | `npm run verify:supabase` — the pre-deploy gate |

---

## 4. What was verified, and how

Against the **live** Supabase project, not mocks:

| Check | Result |
|---|---|
| 18 tables + grants | ✅ all present, PostgREST enumerates them |
| RLS lockdown | ✅ anon key → `401` on every table |
| CRUD round-trip | ✅ insert/read/update/delete |
| Concurrency | ✅ 20 parallel writes, zero lost updates |
| Storage | ✅ upload via app → public URL → public fetch `200` |
| Email auth | ✅ sign-in → session cookie (httpOnly, sameSite=lax) |
| Google provider | ✅ enabled (consent screen not machine-testable) |
| Admin gating | ✅ 17/17 admin pages `200` for admin; `307`/`403` for customer + anon |
| Checkout e2e | ✅ 2-warehouse cart → **2 shipments** w/ correct pickup nicknames |
| Stock + logs | ✅ decremented −2/−1, inventory_logs written w/ reason `order` |
| GST math | ✅ ₹470.39 + ₹15,679.61 = ₹16,150.00 exactly |
| Dynamic filters | ✅ new group created in DB → appears in sidebar → `?stone=ruby` narrowed 24 → 2, **no code change** |
| CMS → storefront | ✅ product edit and settings edit both reflected immediately |
| SEO | ✅ sitemap 48 URLs, PDP JSON-LD w/ price + availability + rating, robots |
| Reviews | ✅ submitted as `approved:false`, hidden from PDP, visible in admin |
| Coupons | ✅ valid applies; invalid now returns an explicit error (see §5) |
| Build gate | ✅ `tsc` + `eslint` + `next build` clean |

---

## 5. Bugs found and fixed this session

1. **Missing table grants.** `schema.sql` created tables inside a `DO` block and
   enabled RLS but never granted privileges to `service_role`, so every read and
   write failed `42501`. Fixed in `supabase/grants.sql`, folded into `schema.sql`.
2. **Invalid coupon codes failed silently.** `computeTotals` only explains
   coupons it can find, so a mistyped code produced no discount *and* no error —
   the Apply button looked broken. Fixed in `prepareCart` and `/api/cart` by
   detecting "code supplied but not found" and returning an explicit message. The
   UI already rendered `couponError`, so the fix surfaces immediately.
3. **Unguarded sort lookup.** `items.sort(sorters[sort])` would silently no-op on
   an unrecognized key. `parseProductQuery` already validates against an
   allowlist so the storefront was never exposed, but the call site now falls
   back to `newest` for untyped callers.

Not bugs (investigated and dismissed with evidence): sorting, pagination, FAQ
rendering, and filter option slugs all turned out to be wrong assertions in my
probe scripts, not defects.

---

## 6. Outstanding

**Blocked on the owner (dashboard actions):**
- Verify a Resend sending domain — until then `onboarding@resend.dev` only
  delivers to the Resend account owner, so **customers get no email**.
- Decide on Supabase "Confirm email" (currently ON, rate-limited unbranded sender).
- Rotate the Resend key (it was pasted in plaintext chat).

**Blocked on credentials:**
- **Cashfree** — replaces the previous Razorpay path. Isolated in
  `src/services/payments.ts` behind `createPaymentOrder` /
  `verifyPaymentSignature`; wiring it does not touch checkout, order or stock
  logic. Store runs in mock mode until then, and `assertPaymentsSafe()` refuses
  mock mode in production.
- **Shiprocket** — needs keys plus two pickup locations named exactly `Assam`
  and `Rajasthan` to match the warehouse `pickupNickname` values.

**Nice to have:**
- The 24 seeded products are Unsplash placeholders; replace before real launch.
- Catalogue filtering narrows in memory. Fine at this scale; past a few thousand
  products push predicates into Postgres (the GIN indexes are already there) or
  add a search index.

---

## 7. Running it

```bash
npm run dev            # real Supabase (uses .env.local)
npm run dev:local      # forced local JSON mode, no network, no email
npm run seed:supabase  # idempotent; :force overwrites
npm run verify:supabase
```
