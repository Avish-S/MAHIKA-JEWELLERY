/** Signs in and loads every admin screen, failing on any error or blank page. */
import puppeteer from "puppeteer-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";

const ROUTES = [
  "/admin",
  "/admin/analytics",
  "/admin/products",
  "/admin/products/new",
  "/admin/products/prd_kundan-emerald-necklace-set",
  "/admin/categories",
  "/admin/filters",
  "/admin/reviews",
  "/admin/orders",
  "/admin/returns",
  "/admin/customers",
  "/admin/coupons",
  "/admin/inbox",
  "/admin/homepage",
  "/admin/homepage/sec_hero",
  "/admin/navigation",
  "/admin/media",
  "/admin/settings",
];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
  defaultViewport: { width: 1440, height: 950 },
});

const page = await browser.newPage();
let failed = false;

await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle2" });
await page.type("#email", "admin@mahika.test");
await page.type("#password", "mahika-admin-2026");
await Promise.all([
  page.waitForNavigation({ waitUntil: "networkidle2", timeout: 60000 }),
  page.click('button[type="submit"]'),
]);
console.log("signed in ->", page.url());

for (const route of ROUTES) {
  const errors = [];
  const onError = (e) => errors.push(e.message);
  page.on("pageerror", onError);

  const res = await page.goto(`${BASE}${route}`, {
    waitUntil: "networkidle2",
    timeout: 90000,
  });
  await new Promise((r) => setTimeout(r, 400));

  const text = await page.evaluate(() => document.body.innerText.trim());
  const status = res?.status() ?? 0;
  const blank = text.length < 40;
  const ok = status === 200 && !blank && errors.length === 0;

  console.log(
    `${ok ? "PASS" : "FAIL"}  ${status}  ${route}${blank ? "  (blank!)" : ""}${
      errors.length ? "  ERR: " + errors[0].slice(0, 60) : ""
    }`,
  );
  if (!ok) failed = true;

  page.off("pageerror", onError);
}

await browser.close();
process.exit(failed ? 1 : 0);
