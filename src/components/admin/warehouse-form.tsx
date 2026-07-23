"use client";

import { saveWarehouseAction, type ActionState } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input } from "@/components/ui/input";
import type { Warehouse } from "@/types";
import { Check } from "lucide-react";
import * as React from "react";

const initial: ActionState = {};

/**
 * Create / edit a fulfilment warehouse (Multi-warehouse support).
 *
 * `pickupNickname` is the load-bearing field: it must match a pickup location
 * registered in the Shiprocket dashboard exactly, because every shipment for
 * this warehouse is booked against that nickname.
 */
export function WarehouseForm({ warehouse }: { warehouse?: Warehouse }) {
  const [state, action, pending] = React.useActionState(
    saveWarehouseAction,
    initial,
  );

  const err = (f: string) => state.fieldErrors?.[f]?.[0];

  return (
    <form action={action} className="flex flex-col gap-3">
      {warehouse && <input type="hidden" name="id" value={warehouse.id} />}

      {state.ok && (
        <p className="flex items-center gap-1.5 text-[10px] text-green-600">
          <Check className="h-3 w-3" aria-hidden />
          Saved.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Name" required error={err("name")}>
          <Input
            name="name"
            defaultValue={warehouse?.name}
            placeholder="Assam"
            required
            invalid={Boolean(err("name"))}
          />
        </Field>

        <Field label="Code" hint="Short internal reference">
          <Input
            name="code"
            defaultValue={warehouse?.code}
            placeholder="AS"
            className="uppercase"
          />
        </Field>
      </div>

      <Field
        label="Shiprocket pickup nickname"
        required
        hint="Must match the pickup location name in Shiprocket exactly"
      >
        <Input
          name="pickupNickname"
          defaultValue={warehouse?.pickupNickname}
          placeholder="Assam"
          required
        />
      </Field>

      <fieldset className="border-t border-line pt-3">
        <legend className="mb-1.5 text-[10px] font-medium uppercase tracking-luxe text-green-900">
          Contact
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact name">
            <Input name="contactName" defaultValue={warehouse?.contactName} />
          </Field>
          <Field label="Phone">
            <Input
              name="phone"
              type="tel"
              defaultValue={warehouse?.phone}
              placeholder="9876543210"
            />
          </Field>
        </div>
        <Field label="Email" className="mt-3">
          <Input name="email" type="email" defaultValue={warehouse?.email} />
        </Field>
      </fieldset>

      <fieldset className="border-t border-line pt-3">
        <legend className="mb-1.5 text-[10px] font-medium uppercase tracking-luxe text-green-900">
          Pickup address
        </legend>
        <div className="flex flex-col gap-3">
          <Field label="Address line 1">
            <Input name="line1" defaultValue={warehouse?.address.line1} />
          </Field>
          <Field label="Address line 2">
            <Input name="line2" defaultValue={warehouse?.address.line2} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="City">
              <Input name="city" defaultValue={warehouse?.address.city} />
            </Field>
            <Field label="State">
              <Input name="state" defaultValue={warehouse?.address.state} />
            </Field>
            <Field label="Pincode">
              <Input
                name="pincode"
                inputMode="numeric"
                defaultValue={warehouse?.address.pincode}
              />
            </Field>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-1.5">
            <Checkbox name="active" defaultChecked={warehouse?.active ?? true} />
            <span className="text-[10px] text-ink-soft">Active</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <Checkbox
              name="isDefault"
              defaultChecked={warehouse?.isDefault ?? false}
            />
            <span className="text-[10px] text-ink-soft">Default warehouse</span>
          </label>
        </div>

        <Button type="submit" size="sm" loading={pending}>
          {warehouse ? "Save" : "Create Warehouse"}
        </Button>
      </div>
    </form>
  );
}
