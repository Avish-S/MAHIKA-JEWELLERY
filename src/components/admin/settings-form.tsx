"use client";

import { saveSettingsAction, type ActionState } from "@/app/actions/admin";
import { Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";
import type { Settings } from "@/types";
import { AlertCircle, Check, Plus, X } from "lucide-react";
import * as React from "react";

const initial: ActionState = {};

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, pending] = React.useActionState(saveSettingsAction, initial);
  const [messages, setMessages] = React.useState<string[]>(
    settings.announcement.messages.length ? settings.announcement.messages : [""],
  );

  const err = (f: string) => state.fieldErrors?.[f]?.[0];

  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error && (
        <p
          role="alert"
          className="flex items-start gap-2 border border-[--color-danger]/30 bg-[--color-danger]/8 px-3 py-2.5 text-[11px] text-[--color-danger]"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="flex items-center gap-2 border border-green-200 bg-green-50 px-3 py-2.5 text-[11px] text-green-700">
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Settings saved — the storefront is updated.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Brand">
          <div className="flex flex-col gap-3">
            <Field label="Store name">
              <Input name="brandName" defaultValue={settings.brand.name} />
            </Field>
            <Field label="Tagline">
              <Input name="tagline" defaultValue={settings.brand.tagline} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Logo URL" hint="Blank = use the wordmark">
                <Input name="logo" defaultValue={settings.brand.logo} />
              </Field>
              <Field label="Favicon URL">
                <Input name="favicon" defaultValue={settings.brand.favicon} />
              </Field>
            </div>
            <Field label="Footer blurb">
              <Textarea
                name="footerBlurb"
                defaultValue={settings.brand.footerBlurb}
                className="min-h-20"
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Contact & social">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Email" className="col-span-2">
              <Input name="email" type="email" defaultValue={settings.contact.email} />
            </Field>
            <Field label="Phone">
              <Input name="phone" defaultValue={settings.contact.phone} />
            </Field>
            <Field label="WhatsApp" hint="With country code">
              <Input name="whatsapp" defaultValue={settings.contact.whatsapp} />
            </Field>
            <Field label="Address" className="col-span-2">
              <Input name="address" defaultValue={settings.contact.address} />
            </Field>
            <Field label="Instagram">
              <Input name="instagram" defaultValue={settings.contact.instagram} />
            </Field>
            <Field label="Facebook">
              <Input name="facebook" defaultValue={settings.contact.facebook} />
            </Field>
            <Field label="Pinterest">
              <Input name="pinterest" defaultValue={settings.contact.pinterest} />
            </Field>
            <Field label="YouTube">
              <Input name="youtube" defaultValue={settings.contact.youtube} />
            </Field>
          </div>
        </Panel>

        <Panel title="Tax (GST)">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Default GST %" hint="Products can override this">
                <Input
                  name="defaultGstRate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="28"
                  defaultValue={settings.tax.defaultGstRate}
                />
              </Field>
              <Field label="GSTIN">
                <Input name="gstin" defaultValue={settings.tax.gstin} />
              </Field>
            </div>
            <label className="flex cursor-pointer items-center gap-2">
              <Checkbox
                name="pricesIncludeGst"
                defaultChecked={settings.tax.pricesIncludeGst}
              />
              <span className="text-[11px] text-ink-soft">
                Displayed prices already include GST
              </span>
            </label>
            <p className="text-[10px] leading-relaxed text-muted">
              This changes how totals are calculated everywhere — when ticked, GST is
              extracted from the price rather than added on top at checkout.
            </p>
          </div>
        </Panel>

        <Panel title="Shipping">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Free shipping above (₹)" hint="0 = never free">
              <Input
                name="freeShippingThreshold"
                type="number"
                min="0"
                defaultValue={settings.shipping.freeShippingThreshold / 100}
              />
            </Field>
            <Field label="Flat rate (₹)">
              <Input
                name="flatRate"
                type="number"
                min="0"
                defaultValue={settings.shipping.flatRate / 100}
              />
            </Field>
            <Field label="Handling fee (₹)">
              <Input
                name="handlingFee"
                type="number"
                min="0"
                defaultValue={settings.shipping.handlingFee / 100}
              />
            </Field>
            <Field label="Pickup PIN code">
              <Input
                name="pickupPincode"
                defaultValue={settings.shipping.pickupPincode}
              />
            </Field>
            <Field label="Delivery days (min)" error={err("estimatedDaysMin")}>
              <Input
                name="estimatedDaysMin"
                type="number"
                min="1"
                defaultValue={settings.shipping.estimatedDaysMin}
                invalid={Boolean(err("estimatedDaysMin"))}
              />
            </Field>
            <Field label="Delivery days (max)">
              <Input
                name="estimatedDaysMax"
                type="number"
                min="1"
                defaultValue={settings.shipping.estimatedDaysMax}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Returns">
          <div className="flex flex-col gap-3">
            <Field label="Return window (days)">
              <Input
                name="returnWindowDays"
                type="number"
                min="0"
                defaultValue={settings.returns.windowDays}
              />
            </Field>
            <Field label="Policy text">
              <Textarea
                name="returnPolicy"
                defaultValue={settings.returns.policy}
                className="min-h-24"
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Announcement ticker">
          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-center gap-2">
              <Checkbox
                name="announcementEnabled"
                defaultChecked={settings.announcement.enabled}
              />
              <span className="text-[11px] text-ink-soft">Show the ticker</span>
            </label>

            <Field label="Utility bar greeting">
              <Input name="greeting" defaultValue={settings.announcement.greeting} />
            </Field>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-luxe text-green-900">
                Messages
              </span>
              {messages.map((message, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    name="announcementMessages"
                    value={message}
                    onChange={(e) =>
                      setMessages(
                        messages.map((m, j) => (j === i ? e.target.value : m)),
                      )
                    }
                    aria-label={`Ticker message ${i + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => setMessages(messages.filter((_, j) => j !== i))}
                    aria-label={`Remove message ${i + 1}`}
                    className="flex h-10 w-8 shrink-0 cursor-pointer items-center justify-center text-muted transition-colors hover:text-[--color-danger]"
                  >
                    <X className="h-3 w-3" aria-hidden />
                  </button>
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setMessages([...messages, ""])}
                className="self-start"
              >
                <Plus className="h-3 w-3" aria-hidden />
                Add message
              </Button>
            </div>
          </div>
        </Panel>

        <Panel title="Promotional popup">
          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-center gap-2">
              <Checkbox name="popupEnabled" defaultChecked={settings.popup.enabled} />
              <span className="text-[11px] text-ink-soft">Show the popup</span>
            </label>

            <Field label="Title">
              <Input name="popupTitle" defaultValue={settings.popup.title} />
            </Field>
            <Field label="Body">
              <Textarea
                name="popupBody"
                defaultValue={settings.popup.body}
                className="min-h-16"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Button label">
                <Input name="popupCtaLabel" defaultValue={settings.popup.ctaLabel} />
              </Field>
              <Field label="Button link">
                <Input name="popupCtaHref" defaultValue={settings.popup.ctaHref} />
              </Field>
              <Field label="Image URL" className="col-span-2">
                <Input name="popupImage" defaultValue={settings.popup.image} />
              </Field>
              <Field label="Delay (ms)">
                <Input
                  name="popupDelayMs"
                  type="number"
                  min="0"
                  defaultValue={settings.popup.delayMs}
                />
              </Field>
              <Field label="Hide for (days)" hint="After dismissal">
                <Input
                  name="popupDismissDays"
                  type="number"
                  min="0"
                  defaultValue={settings.popup.dismissDays}
                />
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title="SEO defaults">
          <div className="flex flex-col gap-3">
            <Field label="Default title">
              <Input name="seoTitle" defaultValue={settings.seo.title} />
            </Field>
            <Field label="Default description">
              <Textarea
                name="seoDescription"
                defaultValue={settings.seo.description}
                className="min-h-20"
              />
            </Field>
            <Field label="Keywords" hint="Comma separated">
              <Input name="seoKeywords" defaultValue={settings.seo.keywords?.join(", ")} />
            </Field>
          </div>
        </Panel>

        <Panel title="Payments">
          <label className="flex cursor-pointer items-center gap-2">
            <Checkbox name="paymentsEnabled" defaultChecked={settings.paymentsEnabled} />
            <span className="text-[11px] text-ink-soft">
              Accept orders and payments
            </span>
          </label>
          <p className="mt-2 text-[10px] leading-relaxed text-muted">
            Untick to run the site as a catalogue only — the cart and checkout are
            hidden. Useful while you are still setting up Razorpay.
          </p>
        </Panel>
      </div>

      <div className="sticky bottom-0 flex justify-end border-t border-line bg-beige-100/95 px-4 py-3 backdrop-blur-sm">
        <Button type="submit" loading={pending} size="lg">
          Save Settings
        </Button>
      </div>
    </form>
  );
}
