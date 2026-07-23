import "server-only";

import { deliveryEstimate } from "@/lib/pricing";
import { formatDate, formatINR } from "@/lib/utils";
import { getSettings } from "./cms";
import type { Order, OrderStatus, Settings } from "@/types";
import { Resend } from "resend";

/**
 * Transactional email (Spec Doc 3B §Notification System).
 *
 * Uses the official Resend SDK. When `RESEND_API_KEY` is absent every send
 * degrades to a logged no-op, so the order and auth flows are unaffected in
 * keyless dev. All templates are inline-styled HTML (email clients strip
 * <style>/external CSS) in Mahika's green + gold + beige brand.
 *
 * Every send is best-effort — a mail outage must never fail a paid order or a
 * sign-up.
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM =
  process.env.EMAIL_FROM ?? "Mahika Jewellery <onboarding@resend.dev>";

/** True when real email can be sent. Read by the UI so its copy stays honest. */
export const emailConfigured = Boolean(RESEND_API_KEY);

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

function adminRecipient(settings: Settings) {
  return (
    process.env.ADMIN_NOTIFICATION_EMAIL ??
    process.env.ADMIN_EMAIL ??
    settings.contact.email
  );
}

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export interface SendResult {
  sent: boolean;
  reason?: string;
}

async function send(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<SendResult> {
  if (!resend) {
    console.info(`[email:skipped] "${opts.subject}" -> ${opts.to}`);
    return { sent: false, reason: "Email provider not configured." };
  }

  try {
    const { error } = await resend.emails.send({
      from: EMAIL_FROM,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      ...(opts.replyTo ? { replyTo: opts.replyTo } : {}),
    });

    if (error) {
      console.error("[email:failed]", error);
      return { sent: false, reason: error.message };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email:error]", error);
    return { sent: false, reason: (error as Error).message };
  }
}

/* ===================================================== brand template ====== */

const C = {
  green: "#0e3b2c",
  greenDeep: "#0b2e22",
  gold: "#c9a24d",
  goldSoft: "#e3cea0",
  beige: "#faf5ec",
  beigeCard: "#fdfaf5",
  ink: "#23262b",
  inkSoft: "#4a4f57",
  muted: "#7b7368",
  line: "#e4dccd",
};

/**
 * Wraps content in the branded shell. `preheader` is the grey preview text
 * clients show next to the subject line.
 */
function shell(opts: {
  brandName: string;
  heading: string;
  preheader: string;
  body: string;
  contact: Settings["contact"];
}) {
  const { brandName, heading, preheader, body, contact } = opts;
  const first = brandName.split(" ")[0].toUpperCase();

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading}</title></head>
<body style="margin:0;padding:0;background:${C.beige};font-family:Arial,Helvetica,sans-serif;color:${C.ink}">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.beige};padding:28px 12px">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${C.beigeCard};border:1px solid ${C.line};border-radius:4px;overflow:hidden">

        <!-- Header -->
        <tr><td style="background:${C.green};padding:26px;text-align:center">
          <div style="font-size:26px;letter-spacing:6px;color:${C.beige};font-weight:600;font-family:Georgia,'Times New Roman',serif">${first}</div>
          <div style="font-size:9px;letter-spacing:4px;color:${C.gold};margin-top:4px">J E W E L L E R Y</div>
        </td></tr>

        <!-- Gold rule -->
        <tr><td style="height:3px;background:${C.gold}"></td></tr>

        <!-- Body -->
        <tr><td style="padding:30px 30px 8px">
          <h1 style="margin:0 0 6px;font-size:22px;color:${C.green};font-family:Georgia,'Times New Roman',serif;font-weight:600">${heading}</h1>
          <div style="height:2px;width:44px;background:${C.gold};margin:0 0 20px"></div>
          ${body}
        </td></tr>

        <!-- Support -->
        <tr><td style="padding:8px 30px 26px">
          <div style="border-top:1px solid ${C.line};padding-top:18px;font-size:12px;color:${C.muted};line-height:1.7">
            Need help? Reach us at
            <a href="mailto:${contact.email}" style="color:${C.green};text-decoration:none">${contact.email}</a>
            ${contact.phone ? ` or <a href="tel:${contact.phone.replace(/\s/g, "")}" style="color:${C.green};text-decoration:none">${contact.phone}</a>` : ""}.
          </div>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:${C.green};padding:22px;text-align:center">
          <div style="font-size:11px;color:${C.goldSoft};letter-spacing:1px">${brandName}</div>
          <div style="font-size:10px;color:#9db3a5;margin-top:6px">${contact.address ?? ""}</div>
          <div style="font-size:10px;color:#7a917f;margin-top:10px">© ${new Date().getFullYear()} ${brandName}. Crafted with perfection.</div>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body></html>`;
}

function button(label: string, href: string) {
  return `<a href="${href}" style="display:inline-block;background:${C.green};color:${C.beige};text-decoration:none;font-size:12px;letter-spacing:1.5px;padding:12px 26px;border-radius:2px">${label.toUpperCase()}</a>`;
}

function itemsTable(order: Order) {
  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid ${C.line};font-size:13px;color:${C.ink}">${i.title} <span style="color:${C.muted}">× ${i.quantity}</span><br><span style="font-size:11px;color:${C.muted}">${i.sku}</span></td>
        <td style="padding:9px 0;border-bottom:1px solid ${C.line};font-size:13px;color:${C.green};text-align:right;white-space:nowrap">${formatINR(i.price * i.quantity)}</td>
      </tr>`,
    )
    .join("");

  const t = order.totals;
  const totals = `
    <tr><td style="padding:6px 0;font-size:12px;color:${C.muted}">Subtotal</td><td style="padding:6px 0;font-size:12px;text-align:right;color:${C.inkSoft}">${formatINR(t.subtotal)}</td></tr>
    ${t.discount > 0 ? `<tr><td style="padding:4px 0;font-size:12px;color:${C.muted}">Discount${t.couponCode ? ` (${t.couponCode})` : ""}</td><td style="padding:4px 0;font-size:12px;text-align:right;color:#1f6b51">− ${formatINR(t.discount)}</td></tr>` : ""}
    <tr><td style="padding:4px 0;font-size:12px;color:${C.muted}">GST</td><td style="padding:4px 0;font-size:12px;text-align:right;color:${C.inkSoft}">${formatINR(t.gst)}</td></tr>
    <tr><td style="padding:4px 0;font-size:12px;color:${C.muted}">Shipping</td><td style="padding:4px 0;font-size:12px;text-align:right;color:${C.inkSoft}">${t.shipping === 0 ? "Free" : formatINR(t.shipping)}</td></tr>
    <tr><td style="padding:10px 0 0;font-size:14px;color:${C.green};font-weight:600;border-top:1px solid ${C.line}">Total</td><td style="padding:10px 0 0;font-size:14px;text-align:right;color:${C.green};font-weight:600;border-top:1px solid ${C.line}">${formatINR(t.total)}</td></tr>`;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}${totals}</table>`;
}

function addressBlock(order: Order) {
  const a = order.address;
  return `<div style="font-size:12px;color:${C.inkSoft};line-height:1.7">
    <strong style="color:${C.ink}">${a.fullName}</strong><br>
    ${a.line1}${a.line2 ? `<br>${a.line2}` : ""}<br>
    ${a.city}, ${a.state} ${a.pincode}<br>
    ${a.phone}
  </div>`;
}

function statusBadge(text: string) {
  return `<span style="display:inline-block;background:${C.gold};color:${C.greenDeep};font-size:10px;letter-spacing:1.5px;padding:5px 12px;border-radius:2px;text-transform:uppercase">${text}</span>`;
}

/* ===================================================== customer emails ===== */

/** Welcome email on first registration. */
export async function sendWelcomeEmail(
  to: string,
  name: string,
): Promise<SendResult> {
  const settings = await getSettings();
  const url = siteUrl();

  const body = `
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">Dear ${escapeHtml(name)},</p>
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">Welcome to ${settings.brand.name}. Your account is ready — you can now shop our collections, save pieces to your wishlist, and track every order from placement to your door.</p>
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft};margin-bottom:22px">Thank you for choosing us. Every piece we make is crafted with care, certified and hallmarked.</p>
    <p style="margin:0">${button("Explore the collection", `${url}/catalogue`)}</p>`;

  return send({
    to,
    subject: `Welcome to ${settings.brand.name}`,
    html: shell({
      brandName: settings.brand.name,
      heading: "Welcome to Mahika",
      preheader: "Your account is ready — explore our collections.",
      body,
      contact: settings.contact,
    }),
  });
}

/** Pure HTML render of the order-confirmation email (used by send + preview). */
export function renderOrderConfirmation(order: Order, settings: Settings): string {
  const url = siteUrl();
  const eta = deliveryEstimate(settings);

  const body = `
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">Dear ${escapeHtml(order.address.fullName)},</p>
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">Thank you for your order. We've received it and will begin preparing your pieces.</p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0 4px">
      <tr>
        <td style="font-size:12px;color:${C.muted}">Order</td>
        <td style="font-size:12px;color:${C.green};text-align:right;font-weight:600">${order.orderNumber}</td>
      </tr>
      <tr>
        <td style="font-size:12px;color:${C.muted};padding-top:4px">Payment</td>
        <td style="font-size:12px;text-align:right;padding-top:4px">${statusBadge(order.payment.status === "paid" ? "Paid" : order.payment.status)}</td>
      </tr>
    </table>

    <div style="margin:18px 0">${itemsTable(order)}</div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px">
      <tr>
        <td valign="top" width="50%" style="padding-right:10px">
          <div style="font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${C.muted};margin-bottom:6px">Delivering to</div>
          ${addressBlock(order)}
        </td>
        <td valign="top" width="50%" style="padding-left:10px">
          <div style="font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${C.muted};margin-bottom:6px">Estimated delivery</div>
          <div style="font-size:13px;color:${C.ink}">${eta.from} – ${eta.to}</div>
          <div style="font-size:11px;color:${C.muted};margin-top:8px">${settings.returns.windowDays}-day easy returns after delivery.</div>
        </td>
      </tr>
    </table>

    <p style="margin:26px 0 0">${button("Track your order", `${url}/order/${order.id}`)}</p>`;

  return shell({
    brandName: settings.brand.name,
    heading: "Order confirmed",
    preheader: `Order ${order.orderNumber} — ${formatINR(order.totals.total)}`,
    body,
    contact: settings.contact,
  });
}

/** Order confirmation — the full receipt. */
export async function sendOrderConfirmation(order: Order): Promise<SendResult> {
  const settings = await getSettings();
  return send({
    to: order.email,
    subject: `Your ${settings.brand.name} order ${order.orderNumber} is confirmed`,
    html: renderOrderConfirmation(order, settings),
  });
}

const STATUS_COPY: Partial<Record<OrderStatus, { heading: string; line: string }>> = {
  packed: {
    heading: "Your order is packed",
    line: "Good news — your order has been carefully packed and is ready to ship.",
  },
  shipped: {
    heading: "Your order has shipped",
    line: "Your order is on its way.",
  },
  out_for_delivery: {
    heading: "Out for delivery",
    line: "Your order is out for delivery and should reach you today.",
  },
  delivered: {
    heading: "Your order has been delivered",
    line: "Your order has been delivered. We hope you love it.",
  },
};

/** Status-change email (packed, shipped, out for delivery, delivered). */
export async function sendOrderStatusEmail(order: Order): Promise<SendResult> {
  const copy = STATUS_COPY[order.status];
  if (!copy) return { sent: false, reason: "No email for this status." };

  const settings = await getSettings();
  const url = siteUrl();

  const tracked = order.shipments.filter((s) => s.awb);
  const tracking =
    order.status === "shipped" && tracked.length
      ? tracked
          .map(
            (s) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.beige};border:1px solid ${C.line};border-radius:3px;margin:12px 0">
          <tr><td style="padding:14px 16px">
            <div style="font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${C.muted};margin-bottom:6px">Tracking${order.shipments.length > 1 ? ` · ${escapeHtml(s.warehouseName)}` : ""}</div>
            <div style="font-size:13px;color:${C.ink}">${s.courier ?? "Courier"} · AWB <strong>${s.awb}</strong></div>
            ${s.estimatedDelivery ? `<div style="font-size:11px;color:${C.muted};margin-top:6px">Expected by ${formatDate(s.estimatedDelivery)}</div>` : ""}
          </td></tr>
        </table>`,
          )
          .join("")
      : "";

  const primaryTracking = tracked[0]?.trackingUrl;
  const body = `
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">Dear ${escapeHtml(order.address.fullName)},</p>
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">${copy.line}</p>
    <p style="font-size:12px;color:${C.muted};margin:14px 0 0">Order <strong style="color:${C.green}">${order.orderNumber}</strong>${order.shipments.length > 1 ? ` · ships in ${order.shipments.length} parcels` : ""}</p>
    ${tracking}
    <p style="margin:24px 0 0">${button(primaryTracking ? "Track shipment" : "View order", primaryTracking || `${url}/order/${order.id}`)}</p>`;

  return send({
    to: order.email,
    subject: `Order ${order.orderNumber} — ${copy.heading.replace("Your order ", "").replace("Your order", "Update")}`,
    html: shell({
      brandName: settings.brand.name,
      heading: copy.heading,
      preheader: copy.line,
      body,
      contact: settings.contact,
    }),
  });
}

/** Branded password reset email (link generated server-side via Admin SDK). */
export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetLink: string,
): Promise<SendResult> {
  const settings = await getSettings();

  const body = `
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">Dear ${escapeHtml(name || "there")},</p>
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">We received a request to reset your ${settings.brand.name} password. Click below to choose a new one. This link expires in an hour.</p>
    <p style="margin:22px 0">${button("Reset my password", resetLink)}</p>
    <p style="font-size:12px;line-height:1.6;color:${C.muted}">If you didn't request this, you can safely ignore this email — your password won't change.</p>`;

  return send({
    to,
    subject: `Reset your ${settings.brand.name} password`,
    html: shell({
      brandName: settings.brand.name,
      heading: "Password reset",
      preheader: "Reset your Mahika Jewellery password.",
      body,
      contact: settings.contact,
    }),
  });
}

/* ======================================================= admin emails ====== */

/** Notify the owner a new order was placed. */
export async function sendAdminNewOrder(order: Order): Promise<SendResult> {
  const settings = await getSettings();
  const url = siteUrl();

  const body = `
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">A new order has been placed and paid.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 4px">
      <tr><td style="font-size:12px;color:${C.muted}">Order</td><td style="font-size:12px;text-align:right;color:${C.green};font-weight:600">${order.orderNumber}</td></tr>
      <tr><td style="font-size:12px;color:${C.muted};padding-top:4px">Customer</td><td style="font-size:12px;text-align:right;color:${C.ink}">${escapeHtml(order.address.fullName)}</td></tr>
      <tr><td style="font-size:12px;color:${C.muted};padding-top:4px">Email</td><td style="font-size:12px;text-align:right;color:${C.ink}">${escapeHtml(order.email)}</td></tr>
      <tr><td style="font-size:12px;color:${C.muted};padding-top:4px">Total</td><td style="font-size:12px;text-align:right;color:${C.green};font-weight:600">${formatINR(order.totals.total)}</td></tr>
    </table>
    <div style="margin:16px 0">${itemsTable(order)}</div>
    <div style="margin:16px 0">
      <div style="font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${C.muted};margin-bottom:6px">Ship to</div>
      ${addressBlock(order)}
    </div>
    <p style="margin:22px 0 0">${button("Open in admin", `${url}/admin/orders/${order.id}`)}</p>`;

  return send({
    to: adminRecipient(settings),
    subject: `New order ${order.orderNumber} — ${formatINR(order.totals.total)}`,
    html: shell({
      brandName: settings.brand.name,
      heading: "New order received",
      preheader: `${order.orderNumber} · ${formatINR(order.totals.total)} · ${order.address.fullName}`,
      body,
      contact: settings.contact,
    }),
    replyTo: order.email,
  });
}

/** Notify the owner of a contact-form / enquiry submission. */
export async function sendAdminContact(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<SendResult> {
  const settings = await getSettings();

  const body = `
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">A customer has sent an enquiry through the website.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0">
      <tr><td style="font-size:12px;color:${C.muted}">From</td><td style="font-size:12px;text-align:right;color:${C.ink}">${escapeHtml(input.name)}</td></tr>
      <tr><td style="font-size:12px;color:${C.muted};padding-top:4px">Email</td><td style="font-size:12px;text-align:right;color:${C.ink}">${escapeHtml(input.email)}</td></tr>
      <tr><td style="font-size:12px;color:${C.muted};padding-top:4px">Subject</td><td style="font-size:12px;text-align:right;color:${C.ink}">${escapeHtml(input.subject)}</td></tr>
    </table>
    <div style="background:${C.beige};border:1px solid ${C.line};border-radius:3px;padding:14px 16px;font-size:13px;line-height:1.7;color:${C.inkSoft};white-space:pre-line">${escapeHtml(input.message)}</div>`;

  return send({
    to: adminRecipient(settings),
    subject: `Enquiry: ${input.subject}`,
    html: shell({
      brandName: settings.brand.name,
      heading: "New enquiry",
      preheader: `${input.name} — ${input.subject}`,
      body,
      contact: settings.contact,
    }),
    replyTo: input.email,
  });
}

/** Notify the owner of a newsletter subscription. */
export async function sendAdminNewsletter(email: string): Promise<SendResult> {
  const settings = await getSettings();

  const body = `
    <p style="font-size:14px;line-height:1.7;color:${C.inkSoft}">A new visitor has subscribed to the newsletter.</p>
    <p style="font-size:14px;color:${C.green};font-weight:600;margin:10px 0">${escapeHtml(email)}</p>`;

  return send({
    to: adminRecipient(settings),
    subject: `New newsletter subscriber`,
    html: shell({
      brandName: settings.brand.name,
      heading: "New subscriber",
      preheader: email,
      body,
      contact: settings.contact,
    }),
    replyTo: email,
  });
}

/* ---------------------------------------------------------------- utils ---- */

function escapeHtml(input: string) {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
