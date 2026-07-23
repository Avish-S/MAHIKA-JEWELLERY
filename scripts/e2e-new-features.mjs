/**
 * Verifies the deployment-readiness features added after the first build:
 *   - contact form → admin inbox
 *   - product variant editor → saved → live on the PDP
 *   - honest order-confirmation copy when email is unconfigured
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";
const SHOT = process.env.SHOT_DIR || ".";
const DB = ".data/db.json";

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
  defaultViewport: { width: 1440, height: 1000 },
});

const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

let failed = false;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
  if (!cond) failed = true;
};
const textOf = () => page.evaluate(() => document.body.innerText);

try {
  // --- 1. Contact form ------------------------------------------------------
  const stamp = `probe-${Date.now()}`;
  await page.goto(`${BASE}/contact`, { waitUntil: "networkidle2" });
  await page.type("#c-name", "Test Buyer");
  await page.type("#c-email", "buyer@example.com");
  await page.type("#c-subject", `Enquiry ${stamp}`);
  await page.type("#c-message", "Do you take custom bridal orders? This is a test.");
  await Promise.all([
    page.waitForResponse((r) => r.url().includes("/api/contact"), { timeout: 20000 }),
    page.evaluate(() => {
      const btns = [...document.querySelectorAll("button")];
      btns.find((b) => /Send Message/i.test(b.textContent))?.click();
    }),
  ]);
  await new Promise((r) => setTimeout(r, 800));
  check("contact form confirms submission", /we'?ll (reply|be in touch)/i.test(await textOf()));

  // --- 2. Sign into admin ---------------------------------------------------
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle2" });
  await page.type("#email", "admin@mahika.test");
  await page.type("#password", "mahika-admin-2026");
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 60000 }),
    page.click('button[type="submit"]'),
  ]);
  check("admin signed in", page.url().endsWith("/admin"));

  // --- 3. Enquiry shows in the inbox ---------------------------------------
  await page.goto(`${BASE}/admin/inbox`, { waitUntil: "networkidle2" });
  const inboxText = await textOf();
  check("enquiry appears in admin inbox", inboxText.includes(stamp), `looking for ${stamp}`);
  check("enquiry body captured", /custom bridal orders/i.test(inboxText));
  await page.screenshot({ path: `${SHOT}/admin-inbox.png` });

  // --- 4. Add a variant to a product ---------------------------------------
  const prodId = "prd_classic-mangalsutra";
  await page.goto(`${BASE}/admin/products/${prodId}`, { waitUntil: "networkidle2" });

  // Click "Add variant", then fill the row's inputs.
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll("button")];
    btns.find((b) => /Add variant/i.test(b.textContent))?.click();
  });
  await new Promise((r) => setTimeout(r, 400));

  const filled = await page.evaluate(() => {
    const set = (sel, val) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const proto = Object.getPrototypeOf(el);
      const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
      setter.call(el, val);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    };
    return (
      set('input[aria-label="Variant 1 option name"]', "Length") &&
      set('input[aria-label="Variant 1 value"]', "18 inch") &&
      set('input[aria-label="Variant 1 SKU"]', "MHK-VAR-18") &&
      set('input[aria-label="Variant 1 price delta"]', "300") &&
      set('input[aria-label="Variant 1 stock"]', "7")
    );
  });
  check("variant row filled", filled);

  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 45000 }).catch(() => {}),
    page.evaluate(() => {
      const btns = [...document.querySelectorAll('button[type="submit"]')];
      btns.find((b) => /Save Changes/i.test(b.textContent))?.click();
    }),
  ]);
  await new Promise((r) => setTimeout(r, 2500));

  // --- 5. Variant persisted in the database --------------------------------
  const db = JSON.parse(await fs.readFile(DB, "utf8"));
  const prod = db.products.find((p) => p.id === prodId);
  const v = prod?.variants?.[0];
  check("variant saved to product", Boolean(v), v ? `${v.name} ${v.value}` : "none");
  check("price delta stored in paise", v?.priceDelta === 30000, String(v?.priceDelta));
  check("variant stock stored", v?.stock === 7, String(v?.stock));

  // --- 6. Variant picker renders on the PDP --------------------------------
  await page.goto(`${BASE}/product/classic-mangalsutra`, { waitUntil: "networkidle2" });
  const pdp = await textOf();
  check("variant picker shows on product page", /18 inch/.test(pdp) && /Length/i.test(pdp));
  await page.screenshot({ path: `${SHOT}/pdp-with-variant.png` });

  // --- 7. Order confirmation copy is honest (email unconfigured) -----------
  // (We don't run a full checkout here; just confirm the string exists in the
  // built page component by checking an existing order if any, else skip.)
  const anyOrder = db.orders?.[0];
  if (anyOrder) {
    await page.goto(`${BASE}/order/${anyOrder.id}`, { waitUntil: "networkidle2" });
    const conf = await textOf();
    check(
      "confirmation copy doesn't falsely claim an email",
      /Your order is confirmed against/i.test(conf) &&
        !/we'?ve emailed a confirmation/i.test(conf),
    );
  } else {
    console.log("SKIP  confirmation copy (no orders in db)");
  }
} catch (e) {
  console.error("FAILED:", e.message);
  await page.screenshot({ path: `${SHOT}/new-features-failure.png`, fullPage: true });
  failed = true;
}

if (errors.length) {
  console.log("\nPAGE ERRORS:");
  errors.slice(0, 6).forEach((e) => console.log("  !", e));
} else {
  console.log("\nno page errors");
}

await browser.close();
process.exit(failed ? 1 : 0);
