# Supabase setup — Mahika Jewellery

Project: **`plzgocrsakznswastovq`** · <https://supabase.com/dashboard/project/plzgocrsakznswastovq>

Credentials are already written into `.env.local` (gitignored). The code is done.
Only the steps marked **YOU** need a human — they use the dashboard, which no API
key can drive.

---

## 1. YOU — apply the schema  ⏱ ~30 seconds

The client library cannot run DDL (`CREATE TABLE`), so this one paste is
required. It creates all 18 tables, their indexes, row-level security, and the
public `media` storage bucket.

1. Open **[SQL Editor → New query](https://supabase.com/dashboard/project/plzgocrsakznswastovq/sql/new)**
2. Copy the entire contents of **`supabase/schema.sql`** into the editor
3. Click **Run**

It is idempotent — re-running it is safe.

Expected result: `Success. No rows returned`.

---

## 2. YOU — enable auth providers  ⏱ ~1 minute

**[Authentication → Providers](https://supabase.com/dashboard/project/plzgocrsakznswastovq/auth/providers)**

- **Email** — enable. For a fast launch turn **"Confirm email" OFF** so customers
  can order immediately; turn it on later if you want verified addresses.
  (The sign-up form handles both cases.)
- **Google** — optional. Needs a Google Cloud OAuth client ID + secret. If you
  skip it, the "Continue with Google" button will error; tell me and I'll hide it.

**[Authentication → URL Configuration](https://supabase.com/dashboard/project/plzgocrsakznswastovq/auth/url-configuration)**

- **Site URL**: `http://localhost:3000` now, your real domain at launch
- **Redirect URLs**: add both
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`
  - …and the same two on your production domain once deployed

---

## 3. ME — seed and verify

Once steps 1–2 are done:

```bash
npm run seed:supabase
```

```bash
npm run verify:supabase
```

`verify:supabase` is a real gate, not a smoke test. It checks credentials, all
18 tables, a full CRUD round-trip, **20 concurrent stock decrements** (proving
the no-overselling guarantee survived the move off Firestore transactions),
Storage upload + public read, and Auth admin access. It exits non-zero on any
failure.

---

## What changed in the move off Firebase

| Was | Now |
|---|---|
| Firestore | Postgres, one table per collection, document in `jsonb` |
| Firestore transactions | Optimistic concurrency on a `version` column, with retry |
| Firebase Storage | Supabase Storage, public `media` bucket |
| Firebase Auth + session cookie | Supabase Auth → verified server-side → our own signed cookie |
| `firestore.rules` deny-all | RLS enabled, zero policies (same effect) |
| `firebase`, `firebase-admin` deps | `@supabase/supabase-js` only |

Nothing above the data adapter changed: the `Adapter` interface is identical, so
every service, page and admin screen works exactly as before.

### Security posture

- The **anon key is safe in the browser** — RLS is on for all 18 tables with no
  policies, so it can read and write nothing. It exists only to sign in.
- The **service-role key is server-only** (`server-only` import, non-public env
  name). All reads and writes go through server actions and route handlers.
- Admin access is still exactly one email (`ADMIN_EMAIL`), derived server-side
  from the verified token — never from client input.

---

## Still outstanding for launch

- [ ] **Rotate the keys pasted in chat** — Supabase service-role key and the
      Resend key. Supabase: Settings → API → *Reset service role key*.
- [ ] `AUTH_SECRET` — set a real one: `openssl rand -hex 32` (required in prod)
- [ ] `NEXT_PUBLIC_SITE_URL` — your real domain
- [ ] Resend — verify a sending domain, set `EMAIL_FROM`
- [ ] **Cashfree** keys → payment integration (currently Razorpay-shaped; I'll
      swap it when you send them)
- [ ] **Shiprocket** keys + register pickup locations named exactly
      **`Assam`** and **`Rajasthan`** to match the warehouse nicknames
