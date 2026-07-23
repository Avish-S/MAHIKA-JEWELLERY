/**
 * Proves the spec's central claim (Doc 1A §9, "No hardcoded filters"):
 * an admin can create a filter group and it becomes a real, working facet on
 * the storefront — sidebar block, product-editor picker and URL filter — with
 * no code change and no deploy.
 */
import puppeteer from "puppeteer-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";
const SHOT = process.env.SHOT_DIR || ".";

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
  // --- 1. Sign in to admin -------------------------------------------------
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle2" });
  await page.type("#email", "admin@mahika.test");
  await page.type("#password", "mahika-admin-2026");
  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 60000 }),
    page.click('button[type="submit"]'),
  ]);
  check("admin signed in", page.url().endsWith("/admin"), page.url());

  // --- 2. Create a brand new filter group ----------------------------------
  await page.goto(`${BASE}/admin/filters`, { waitUntil: "networkidle2" });

  // The "New filter group" panel is the last form with a name field.
  const created = await page.evaluate(() => {
    const forms = [...document.querySelectorAll("form")];
    const target = forms.find((f) => {
      const n = f.querySelector('input[name="name"]');
      return n && !f.querySelector('input[name="id"]');
    });
    if (!target) return false;
    const name = target.querySelector('input[name="name"]');
    name.value = "Stone";
    name.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  });
  check("new-group form found", created);

  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 30000 }).catch(() => {}),
    page.evaluate(() => {
      const forms = [...document.querySelectorAll("form")];
      const target = forms.find(
        (f) => f.querySelector('input[name="name"]') && !f.querySelector('input[name="id"]'),
      );
      target.querySelector('button[type="submit"]').click();
    }),
  ]);
  await new Promise((r) => setTimeout(r, 2500));

  await page.goto(`${BASE}/admin/filters`, { waitUntil: "networkidle2" });
  const adminText = await textOf();
  // innerText reflects CSS text-transform, and panel titles are uppercased.
  check("group created in admin", /STONE/i.test(adminText));
  check("group got a key", /key: stone/.test(adminText), "slug auto-generated");

  // --- 3. Add options to it -------------------------------------------------
  // Every static group renders its own option form, so target the one inside
  // the Stone panel rather than the first one on the page.
  for (const label of ["Ruby", "Sapphire"]) {
    const added = await page.evaluate((value) => {
      const panel = [...document.querySelectorAll("section")].find(
        (s) =>
          /key: stone/.test(s.innerText) && s.querySelector('input[name="groupId"]'),
      );
      if (!panel) return false;

      const form = panel.querySelector('form:has(input[name="label"])');
      if (!form) return false;

      const input = form.querySelector('input[name="label"]');
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      form.querySelector('button[type="submit"]').click();
      return true;
    }, label);

    if (!added) check(`option form for Stone found (${label})`, false);
    await new Promise((r) => setTimeout(r, 2500));
    await page.goto(`${BASE}/admin/filters`, { waitUntil: "networkidle2" });
  }

  // Assert the options landed on *Stone*, not on some other group.
  const stonePanel = await page.evaluate(() => {
    const panel = [...document.querySelectorAll("section")].find((s) =>
      /key: stone/.test(s.innerText),
    );
    return panel?.innerText ?? "";
  });
  check(
    "options added to the Stone group",
    /Ruby/.test(stonePanel) && /Sapphire/.test(stonePanel),
    stonePanel.replace(/\n/g, " ").slice(0, 90),
  );

  // --- 4. The product editor now offers the new attribute -------------------
  await page.goto(`${BASE}/admin/products/new`, { waitUntil: "networkidle2" });
  const editorText = await textOf();
  check(
    "product editor grew a Stone picker (no code change)",
    /Stone/.test(editorText) && /Ruby/.test(editorText),
  );
  await page.screenshot({ path: `${SHOT}/filter-in-product-editor.png` });

  // --- 5. Tag a real product with it ---------------------------------------
  const prodId = "prd_kundan-emerald-necklace-set";
  await page.goto(`${BASE}/admin/products/${prodId}`, { waitUntil: "networkidle2" });

  const ticked = await page.evaluate(() => {
    const box = document.querySelector('input[name="attr:stone"][value="ruby"]');
    if (!box) return false;
    box.click();
    return true;
  });
  check("stone:ruby checkbox present on product", ticked);

  await Promise.all([
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 45000 }).catch(() => {}),
    page.evaluate(() => {
      const btns = [...document.querySelectorAll('button[type="submit"]')];
      btns.find((b) => /Save Changes/i.test(b.textContent))?.click();
    }),
  ]);
  await new Promise((r) => setTimeout(r, 2500));

  // --- 6. It is now a live facet on the storefront --------------------------
  await page.goto(`${BASE}/catalogue`, { waitUntil: "networkidle2" });
  const sidebar = await page.evaluate(
    () => document.querySelector("aside")?.innerText ?? "",
  );
  check("Stone block appears in the storefront sidebar", /STONE/i.test(sidebar));
  check("Ruby option rendered with a live count", /Ruby\s*\(1\)/i.test(sidebar),
    sidebar.match(/Ruby[^\n]*/)?.[0]);
  await page.screenshot({ path: `${SHOT}/filter-on-storefront.png` });

  // --- 7. And it actually filters ------------------------------------------
  await page.goto(`${BASE}/catalogue?stone=ruby`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  const filtered = await textOf();
  check(
    "URL filter ?stone=ruby narrows the catalogue to 1",
    /SHOWING 1–1 OF 1 PRODUCT/i.test(filtered),
    filtered.match(/SHOWING[^\n]*/i)?.[0],
  );
  check(
    "and it's the right product",
    /Kundan Emerald Necklace Set/.test(filtered),
  );
} catch (e) {
  console.error("FAILED:", e.message);
  await page.screenshot({ path: `${SHOT}/filter-failure.png`, fullPage: true });
  failed = true;
}

if (errors.length) {
  console.log("\nPAGE ERRORS:");
  errors.slice(0, 5).forEach((e) => console.log("  !", e));
}

await browser.close();
process.exit(failed ? 1 : 0);
