# Mahika Jewellery

A premium jewellery e-commerce platform with an admin CMS where nearly every
business-facing element is editable without code.

Built to the combined specification (PRD 1A/1B, UI/UX 2A/2B, Technical 3A/3B,
Design System 4, and the V2 Addendum).

---

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. **No configuration is required to run it.**

```bash
cp .env.example .env.local   # then edit
```

Sign in to the admin console at <http://localhost:3000/admin/login> using the
`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local` — the account is created on
the first sign-in attempt.

---

## The one idea worth understanding

**Nothing business-facing is hardcoded.** The homepage is an ordered list of
sections read from the database; the filter sidebar is built from filter groups
the admin creates; the nav, footer, GST rate, shipping rules and policy pages all
come from the `settings` document.

The consequence: to add a "Stone" filter, the owner adds a filter group in
Admin → Dynamic Filters. A Stone picker appears on the product editor, a Stone
block appears in the storefront sidebar, and it becomes URL-filterable
(`?stone=ruby`) — with **no code change and no deploy**.

---

## It runs before you have any keys

Every integration has a documented fallback, so the store is fully clickable from
the first `npm run dev`, and each key you add upgrades one slice:

| Concern  | Without keys                                                                      | With keys                              |
| -------- | -------------------------------------------------------------------------------- | -------------------------------------- |
| Database | `.data/db.json`, seeded, edits persist                                            | Supabase Postgres                      |
| Auth     | scrypt + signed cookie                                                            | Supabase Auth (email/password + Google)|
| Payments | mock — still verifies a signature, deducts stock atomically, creates a real order | Cashfree (pending keys)                |
| Shipping | your configured flat/free rules                                                   | Shiprocket live rates + webhooks       |
| Uploads  | paste an image URL                                                                | Supabase Storage                       |
| Email    | logged no-op; UI copy adjusts to not claim an email was sent                       | Resend (branded transactional emails)  |

Mock payments are **refused in production** (`assertPaymentsSafe`), and the
mock-pay endpoint 404s whenever real keys exist. You cannot ship a store that
takes fake money by accident.

Switching to Supabase is a `.env.local` change — set `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` (plus the two `NEXT_PUBLIC_SUPABASE_*` values for
browser sign-in) and both `dataBackend` and `authMode` flip. No code changes.
Run `supabase/schema.sql` + `supabase/grants.sql` once, then
`npm run seed:supabase` and `npm run verify:supabase`.

## Authentication

Two modes, chosen automatically by `authMode` (in `src/lib/config.ts`):

- **`supabase`** (public config + service-role key both present): the browser
  signs in with **email/password or Google** via the Supabase client SDK, gets an
  access token, and posts it to `/api/auth/session`. The server verifies it with
  the service-role client and mints an httpOnly session cookie — the browser
  never holds the session that authorizes anything. Google uses a redirect and
  lands on `/auth/callback`, which performs the same exchange. On first sign-up
  the profile is written to Postgres and a welcome email goes out. Password reset
  uses a **branded** email (Supabase generates the link, Resend delivers it).
- **`local`** (keyless dev): scrypt password + signed cookie.

Both modes converge on the *same* signed cookie, so `getCurrentUser` has one code
path and costs no network call per request.

**Admin access is exactly one email.** The role is derived server-side from the
verified email against `ADMIN_EMAIL` — never from anything the client sends. A
customer can never obtain the admin role; the owner gets it automatically on
sign-in. Every admin route, server action and admin API re-checks this
(`isAdmin()`), so a guarded layout is never the only gate. Verified end-to-end: a
customer account gets `307` on every `/admin` page and `403` on every admin API
route.

## Email (Resend)

`src/services/notify.ts` sends via the official Resend SDK, degrading to a logged
no-op without `RESEND_API_KEY`. Customers get: welcome, order confirmation, packed,
shipped (with tracking), delivered, and password reset. The owner
(`ADMIN_NOTIFICATION_EMAIL`) gets: new order, contact/enquiry, and newsletter
signup. All templates are premium inline-styled HTML in the green/gold brand.
Preview them in dev at `/api/dev/email-preview?type=order` (disabled in
production).

---

## Architecture

```
src/
  app/
    (storefront)/   home, catalogue, product, cart, checkout, order, account
    admin/          (dashboard)/ is auth-gated; login/ deliberately is not
    api/            search, cart, checkout, webhooks, media
    actions/        server actions (auth, admin, returns)
  components/       ui/ primitives · layout/ · home/ · catalogue/ · admin/
  services/         db (adapter) · catalog · cms · orders · payments · shipping
  lib/              pricing · product-query · utils
  types/            the whole domain model
  data/             seed content (initial data only — never read at runtime)
```

**The data layer** is an `Adapter` interface with two implementations. Everything
above it is backend-agnostic:

```ts
db.list<Product>("products");
db.transact<Product>("products", id, (current) => next); // atomic, version-guarded
```

---

## Money and stock: the two things that must not be wrong

- **Money is always integer paise.** Never a float. Formatted only at render.
  The server recomputes every total from the database at checkout and ignores
  whatever the client claims — the client only ever sends ids and quantities.
- **GST** is extracted from inclusive prices (`gross / (1 + rate)`), computed per
  line so mixed rates stay correct, with any discount spread proportionally.
- **Stock is only ever reduced after a verified payment signature**, through a
  transaction that re-reads current stock. Two shoppers racing for the last piece
  cannot both win. If any line fails, applied decrements are rolled back.
- **Checkout is idempotent** — the payment handler can fire twice on a flaky
  network; a duplicate would otherwise deduct stock twice.

---

## Verify it yourself

These drive a real browser against `npm run dev` (they use the Chrome already
installed on the machine — no Chromium download).

```bash
npm run dev

node scripts/e2e-checkout.mjs        # a full purchase, end to end
node scripts/e2e-dynamic-filter.mjs  # admin creates a filter → it goes live
node scripts/smoke-admin.mjs         # every admin screen loads, error-free
```

They assert **side effects, not pixels**:

- `e2e-checkout` — stock deducted exactly once, one order created, signature and
  `verifiedAt` stored, shipment created, and the GST arithmetic exact
  (`169903 + 5097 = 175000` on a ₹1,750 ring at 3% inclusive).
- `e2e-dynamic-filter` — signs in, creates a "Stone" group with options, watches
  a Stone picker appear in the product editor, tags a product, then asserts the
  storefront sidebar grew a Stone block and `?stone=ruby` narrows the catalogue
  to exactly that product. No code change anywhere in between.

---

## Security

- `proxy.ts` (Next 16's renamed middleware) is an **optimistic** cookie check
  only. The real authorization lives in the admin layout and is re-checked inside
  **every** server action — a server action is a public endpoint, and a guarded
  layout does not stop anyone POSTing straight to it.
- Passwords: scrypt with a per-user salt, compared in constant time.
- Payment signatures and webhooks: HMAC, compared in constant time. The payment
  webhook verifies against the **raw** body.
- Products are archived, never deleted, so order history can't be broken. Hard
  delete is admin-only and refuses non-archived products.
- Reviews are held for moderation by default.
- `AUTH_SECRET` is mandatory in production; the app refuses to boot without it.

---

## Notes for whoever works on this next

- **Next.js 16**: `middleware` → `proxy.ts`; `params`/`searchParams` are async;
  `revalidateTag` needs a second argument. Read `node_modules/next/dist/docs/`
  before assuming an API — it ships with the repo for that reason.
- **lucide-react v1 removed all brand icons.** Instagram/Facebook/Pinterest/
  YouTube are hand-inlined in `components/ui/social-icons.tsx`. Facebook is a
  _filled_ glyph on purpose: the stroked outline collapses into a blob below
  ~16px, which is the size it ships at.
- **The local adapter invalidates on file mtime.** Load-bearing, not an
  optimisation — Next bundles route handlers and pages separately, so this module
  can exist twice in one server. Without the check, an order written by the
  checkout API is invisible to the order page (it 404s).
- **Postgres can't express the dynamic filter system in one indexed query** (one
  `array-contains-any` per query). The catalogue narrows on indexed fields and
  applies the remaining predicates in memory. Past a few thousand products, move
  to a search index — the spec anticipates this (Doc 3B §Search Engine).
- Seed data lives in `src/data/seed.ts` and is _initial data only_. Delete
  `.data/db.json` to re-seed. Nothing reads it at render time.

---

## Deploy

**The app (Vercel).** Push to GitHub, import to Vercel, set the environment
variables from `.env.example`, and point `NEXT_PUBLIC_SITE_URL` at the real
domain.

**Supabase (once).** Run the two SQL files in the Supabase dashboard → SQL
Editor:

```
supabase/schema.sql   -- 18 tables, indexes, RLS, the public `media` bucket
supabase/grants.sql   -- table privileges for service_role
```

Then seed and verify:

```bash
npm run seed:supabase
npm run verify:supabase
```

RLS is enabled with **no policies**, and `anon`/`authenticated` are granted
nothing — so the browser can read and write nothing directly. Every read and
write goes through the server with the service-role key, which bypasses RLS by
design. Storage allows public read of the `media` bucket so product images load,
and denies client writes. This is verified: the anon key returns `401` on every
table.

**Supabase auth settings (once).**

- **Authentication → Providers:** enable **Email** and **Google**.
- **Authentication → URL Configuration:** set the Site URL, and add
  `<site>/auth/callback` and `<site>/reset-password` as redirect URLs.
- Decide whether **Confirm email** stays on; see `GO-LIVE.md` step 3.

**Before going live:**

- Set `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (and the two
  `NEXT_PUBLIC_SUPABASE_*` values). This is the keystone: it moves the data layer
  onto Postgres AND turns on Supabase Auth. Without it the app stays on local
  JSON, which won't survive Vercel's read-only filesystem.
- Set `ADMIN_EMAIL` to the exact email that should have admin access, and
  `ADMIN_NOTIFICATION_EMAIL` to where owner alerts should go.
- Verify a sending domain in Resend and set `EMAIL_FROM` to an address on it (the
  `onboarding@resend.dev` default only sends to your own Resend account email).
- Set a real `AUTH_SECRET` (`openssl rand -hex 32`) — **required** in production;
  it signs the session cookie in both auth modes.
- Add the Cashfree keys (or turn payments off in Admin → Settings to run
  catalogue-only), and point the Shiprocket webhook at `/api/webhooks/shiprocket`.
- **Rotate any secret that was ever shared in plaintext** (e.g. pasted into a
  chat) — the Resend key especially.

> **Admin access.** Admin is exactly `ADMIN_EMAIL`, enforced server-side on every
> admin route, server action and API — a customer can never reach `/admin`.
> Verified end-to-end: a customer account gets `307` on every admin page and
> `403` on every admin API route, and an anonymous request gets `403` too.
