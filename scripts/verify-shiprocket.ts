/**
 * Shiprocket connectivity + setup check.
 *
 *   npm run verify:shiprocket
 *
 * Authenticates with the API user, confirms the pickup locations the store
 * needs exist (named exactly to match each warehouse's pickupNickname), and
 * runs a live serviceability quote. Exits non-zero on any failure so it doubles
 * as a pre-launch gate for shipping.
 */
import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  const file = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

const API = "https://apiv2.shiprocket.in/v1/external";

// The pickup locations the store expects — these must match the warehouse
// `pickupNickname` values (Admin → Warehouses), or split shipments fail.
const REQUIRED_PICKUPS = ["Assam", "Rajasthan"];

const results: { name: string; ok: boolean; detail: string }[] = [];
function record(name: string, ok: boolean, detail = "") {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  console.log("\nVerifying Shiprocket…\n");

  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;

  if (!email || !password) {
    record("credentials", false, "SHIPROCKET_EMAIL / SHIPROCKET_PASSWORD not set");
    return finish();
  }
  record("credentials", true, email);

  /* -------------------------------------------------------------- auth ---- */
  let token = "";
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json()) as { token?: string; message?: string };
    if (!res.ok || !data.token) {
      record("authenticate", false, data.message ?? `HTTP ${res.status}`);
      return finish();
    }
    token = data.token;
    record("authenticate", true, "token issued (valid ~10 days)");
  } catch (e) {
    record("authenticate", false, (e as Error).message);
    return finish();
  }

  const auth = { Authorization: `Bearer ${token}` };

  /* --------------------------------------------------- pickup locations ---- */
  try {
    const res = await fetch(`${API}/settings/company/pickup`, { headers: auth });
    const data = (await res.json()) as {
      data?: { shipping_address?: { pickup_location: string }[] };
    };
    const names = (data.data?.shipping_address ?? []).map((a) => a.pickup_location);
    record("pickup locations exist", names.length > 0, names.join(", ") || "none configured");

    for (const need of REQUIRED_PICKUPS) {
      const found = names.some((n) => n.trim().toLowerCase() === need.toLowerCase());
      record(
        `pickup "${need}" registered`,
        found,
        found ? "matches a warehouse" : `create it in Shiprocket → Settings → Pickup Addresses (name it exactly "${need}")`,
      );
    }
  } catch (e) {
    record("pickup locations", false, (e as Error).message);
  }

  /* ----------------------------------------------------- serviceability ---- */
  try {
    const params = new URLSearchParams({
      pickup_postcode: "781001", // Assam warehouse
      delivery_postcode: "110001", // Delhi
      weight: "0.5",
      cod: "0",
    });
    const res = await fetch(`${API}/courier/serviceability?${params}`, { headers: auth });
    const data = (await res.json()) as {
      data?: { available_courier_companies?: { courier_name: string; rate: number }[] };
    };
    const couriers = data.data?.available_courier_companies ?? [];
    if (couriers.length) {
      const best = couriers.reduce((a, b) => (a.rate <= b.rate ? a : b));
      record(
        "live rate quote (781001 → 110001)",
        true,
        `${couriers.length} couriers, cheapest ${best.courier_name} ₹${best.rate}`,
      );
    } else {
      record(
        "live rate quote",
        false,
        "no couriers returned — check the pickup pincode is serviceable / KYC complete",
      );
    }
  } catch (e) {
    record("serviceability", false, (e as Error).message);
  }

  /* ------------------------------------------------------------ config ---- */
  record(
    "webhook token set",
    Boolean(process.env.SHIPROCKET_WEBHOOK_TOKEN),
    process.env.SHIPROCKET_WEBHOOK_TOKEN
      ? "SHIPROCKET_WEBHOOK_TOKEN present"
      : "set SHIPROCKET_WEBHOOK_TOKEN and add the same value in Shiprocket's webhook config",
  );

  finish();
}

function finish() {
  const failed = results.filter((r) => !r.ok);
  console.log(
    `\n${failed.length === 0 ? "✓ Shiprocket ready." : `✗ ${failed.length} item(s) need attention.`}\n`,
  );
  process.exit(failed.length === 0 ? 0 : 1);
}

void main();
