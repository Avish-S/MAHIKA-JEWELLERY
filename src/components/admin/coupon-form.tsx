"use client";

import { saveCouponAction, type ActionState } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import type { Category, Coupon } from "@/types";
import { Check } from "lucide-react";
import * as React from "react";

const initial: ActionState = {};

/** ISO timestamp → the `yyyy-MM-ddThh:mm` shape datetime-local requires. */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export function CouponForm({
  coupon,
  categories,
}: {
  coupon?: Coupon;
  categories: Category[];
}) {
  const [state, action, pending] = React.useActionState(saveCouponAction, initial);
  const [type, setType] = React.useState<Coupon["type"]>(coupon?.type ?? "percent");

  const err = (f: string) => state.fieldErrors?.[f]?.[0];

  // Reading the clock during render is impure and would differ between the
  // server and client pass. Freeze "now" once, on mount.
  const [now] = React.useState(() => Date.now());

  const defaultStart = coupon
    ? toLocalInput(coupon.startsAt)
    : toLocalInput(new Date(now).toISOString());
  const defaultEnd = coupon
    ? toLocalInput(coupon.expiresAt)
    : toLocalInput(new Date(now + 90 * 86_400_000).toISOString());

  return (
    <form action={action} className="flex flex-col gap-3">
      {coupon && <input type="hidden" name="id" value={coupon.id} />}

      {state.ok && (
        <p className="flex items-center gap-1.5 text-[10px] text-green-600">
          <Check className="h-3 w-3" aria-hidden />
          Saved.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Code" required error={err("code")}>
          <Input
            name="code"
            defaultValue={coupon?.code}
            placeholder="FESTIVE500"
            required
            className="uppercase"
            invalid={Boolean(err("code"))}
          />
        </Field>

        <Field label="Type">
          <Select
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as Coupon["type"])}
          >
            <option value="percent">Percentage off</option>
            <option value="flat">Flat amount off</option>
          </Select>
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          name="description"
          defaultValue={coupon?.description}
          className="min-h-14"
          placeholder="Shown to staff only"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label={type === "percent" ? "Percentage (%)" : "Amount (₹)"}
          required
          error={err("value")}
        >
          <Input
            name="value"
            type="number"
            step="0.01"
            min="1"
            defaultValue={
              coupon
                ? coupon.type === "percent"
                  ? coupon.value
                  : coupon.value / 100
                : ""
            }
            required
            invalid={Boolean(err("value"))}
          />
        </Field>

        <Field
          label="Max discount (₹)"
          hint={type === "percent" ? "0 = uncapped" : "Not used for flat"}
        >
          <Input
            name="maxDiscount"
            type="number"
            min="0"
            defaultValue={(coupon?.maxDiscount ?? 0) / 100}
            disabled={type === "flat"}
          />
        </Field>

        <Field label="Min order value (₹)">
          <Input
            name="minOrderValue"
            type="number"
            min="0"
            defaultValue={(coupon?.minOrderValue ?? 0) / 100}
          />
        </Field>

        <Field label="Total usage limit" hint="0 = unlimited">
          <Input
            name="usageLimit"
            type="number"
            min="0"
            defaultValue={coupon?.usageLimit ?? 0}
          />
        </Field>

        <Field label="Per-customer limit" hint="0 = unlimited">
          <Input
            name="perUserLimit"
            type="number"
            min="0"
            defaultValue={coupon?.perUserLimit ?? 1}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts" required>
          <Input
            name="startsAt"
            type="datetime-local"
            defaultValue={defaultStart}
            required
          />
        </Field>
        <Field label="Expires" required error={err("expiresAt")}>
          <Input
            name="expiresAt"
            type="datetime-local"
            defaultValue={defaultEnd}
            required
            invalid={Boolean(err("expiresAt"))}
          />
        </Field>
      </div>

      <fieldset className="border-t border-line pt-3">
        <legend className="mb-1.5 text-[10px] font-medium uppercase tracking-luxe text-green-900">
          Limit to categories
        </legend>
        <p className="mb-2 text-[10px] text-muted">
          Leave unticked to apply to the whole cart.
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5">
          {categories.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-1.5">
              <Checkbox
                name="categoryIds"
                value={c.id}
                defaultChecked={coupon?.categoryIds.includes(c.id)}
              />
              <span className="text-[10px] text-ink-soft">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <label className="flex cursor-pointer items-center gap-1.5">
          <Checkbox name="active" defaultChecked={coupon?.active ?? true} />
          <span className="text-[10px] text-ink-soft">Active</span>
        </label>

        <Button type="submit" size="sm" loading={pending}>
          {coupon ? "Save" : "Create Coupon"}
        </Button>
      </div>
    </form>
  );
}
