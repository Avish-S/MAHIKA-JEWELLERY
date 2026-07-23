/**
 * End-to-end checkout verification.
 *
 * Drives the real browser through: product → add to bag → checkout → pay →
 * confirmation, then asserts the side effects that matter (stock deducted
 * exactly once, order recorded, totals correct).
 */
import puppeteer from "puppeteer-core";
import fs from "node:fs/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";
const SHOT = process.env.SHOT_DIR || ".";
const DB = ".data/db.json";

const readDb = async () => JSON.parse(await fs.readFile(DB, "utf8"));
const findProduct = (db, slug) => db.products.find((p) => p.slug === slug);

const SLUG = "floral-kundan-ring";

const before = await readDb();
const stockBefore = findProduct(before, SLUG).stock;
const ordersBefore = before.orders.length;
console.log(`stock before: ${stockBefore}, orders before: ${ordersBefore}`);

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
  defaultViewport: { width: 1440, height: 950 },
});

const page = await browser.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

const clickByText = async (text) => {
  const buttons = await page.$$("button");
  for (const b of buttons) {
    const t = await page.evaluate((el) => el.textContent?.trim(), b);
    if (t === text) {
      await b.click();
      return true;
    }
  }
  return false;
};

let failed = false;
const check = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
  if (!cond) failed = true;
};

try {
  // 1. Add to bag from the PDP.
  await page.goto(`${BASE}/product/${SLUG}`, { waitUntil: "networkidle2" });
  const added = await clickByText("Add to Bag");
  check("add to bag clicked", added);
  await new Promise((r) => setTimeout(r, 700));

  // 2. Checkout. The form is client-rendered after the cart resolves against
  // the server, so wait for the field rather than guessing a delay.
  await page.goto(`${BASE}/checkout`, { waitUntil: "networkidle2" });
  await page.waitForSelector("#email", { timeout: 30000 });

  const bodyText = await page.evaluate(() => document.body.innerText);
  check("checkout shows test-mode banner", /Test mode/i.test(bodyText));

  // 3. Fill the address form.
  await page.type("#email", "buyer@example.com");
  await page.type("#fullName", "Ananya Iyer");
  await page.type("#phone", "9876543210");
  await page.type("#line1", "12 Carter Road");
  await page.type("#city", "Mumbai");
  await page.select("#state", "Maharashtra");
  await page.type("#pincode", "400050");
  await page.screenshot({ path: `${SHOT}/checkout-filled.png` });

  // 4. Pay.
  const paid = await (async () => {
    const buttons = await page.$$('button[type="submit"]');
    for (const b of buttons) {
      const t = await page.evaluate((el) => el.textContent, b);
      if (/Pay/i.test(t ?? "")) {
        await b.click();
        return true;
      }
    }
    return false;
  })();
  check("pay clicked", paid);

  await page.waitForFunction(() => location.pathname.startsWith("/order/"), {
    timeout: 45000,
  });
  console.log("landed on:", page.url());
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: `${SHOT}/order-confirmation.png`, fullPage: true });

  const orderText = await page.evaluate(() => document.body.innerText);
  check("confirmation shown", /Thank you for your order/i.test(orderText));
  check("order number present", /MHK\d{4}\d{5}/.test(orderText),
    orderText.match(/MHK\d+/)?.[0]);

  // 5. Side effects.
  const after = await readDb();
  const stockAfter = findProduct(after, SLUG).stock;
  const ordersAfter = after.orders.length;

  check("stock deducted exactly once", stockAfter === stockBefore - 1,
    `${stockBefore} -> ${stockAfter}`);
  check("one order created", ordersAfter === ordersBefore + 1,
    `${ordersBefore} -> ${ordersAfter}`);

  const order = after.orders.at(-1);
  check("payment marked paid", order.payment.status === "paid");
  check("signature stored", Boolean(order.payment.razorpaySignature));
  check("verifiedAt stored", Boolean(order.payment.verifiedAt));
  check("status confirmed", order.status === "confirmed");
  check("timeline seeded", order.timeline.length >= 1);
  check("shipment created", Boolean(order.shipment?.awb), order.shipment?.awb);

  // Totals: ring is 1750 rupees = 175000 paise, GST 3% inclusive.
  const t = order.totals;
  check("subtotal correct", t.subtotal === 175000, String(t.subtotal));
  check("gst extracted from inclusive price", t.taxable + t.gst === t.subtotal,
    `${t.taxable} + ${t.gst} = ${t.taxable + t.gst}`);
  check("shipping applied under threshold", t.shipping === 9900, String(t.shipping));
  check("total = goods + shipping", t.total === t.subtotal + t.shipping,
    String(t.total));
} catch (e) {
  console.error("FAILED:", e.message);
  await page.screenshot({ path: `${SHOT}/checkout-failure.png`, fullPage: true });
  failed = true;
}

if (errors.length) {
  console.log("\nCONSOLE ERRORS:");
  errors.slice(0, 8).forEach((e) => console.log("  !", e));
} else {
  console.log("\nno console errors");
}

await browser.close();
process.exit(failed ? 1 : 0);
