"use client";

import {
  saveFilterGroupAction,
  saveFilterOptionAction,
  type ActionState,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/input";
import type { Category, FilterGroup } from "@/types";
import { Check, Plus } from "lucide-react";
import * as React from "react";

const initial: ActionState = {};

export function FilterGroupForm({
  group,
  categories,
  nextOrder,
}: {
  group?: FilterGroup;
  categories: Category[];
  nextOrder?: number;
}) {
  const [state, action, pending] = React.useActionState(
    saveFilterGroupAction,
    initial,
  );
  const [type, setType] = React.useState<FilterGroup["type"]>(group?.type ?? "checkbox");
  const [source, setSource] = React.useState<FilterGroup["source"]>(
    group?.source ?? "static",
  );

  const err = (f: string) => state.fieldErrors?.[f]?.[0];

  return (
    <form action={action} className="flex flex-col gap-3">
      {group && <input type="hidden" name="id" value={group.id} />}

      {state.ok && (
        <p className="flex items-center gap-1.5 text-[10px] text-green-600">
          <Check className="h-3 w-3" aria-hidden />
          Saved.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Name" required error={err("name")}>
          <Input
            name="name"
            defaultValue={group?.name}
            placeholder="e.g. Stone"
            required
            invalid={Boolean(err("name"))}
          />
        </Field>

        <Field
          label="Key"
          hint="Used in the URL and on products"
          error={err("slug")}
        >
          <Input
            name="slug"
            defaultValue={group?.slug}
            placeholder="auto from name"
            invalid={Boolean(err("slug"))}
          />
        </Field>

        <Field label="Options come from">
          <Select
            name="source"
            value={source}
            onChange={(e) => setSource(e.target.value as FilterGroup["source"])}
          >
            <option value="static">Custom options</option>
            <option value="categories">Categories (automatic)</option>
            <option value="collections">Collections (automatic)</option>
          </Select>
        </Field>

        <Field label="Control type">
          <Select
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as FilterGroup["type"])}
          >
            <option value="checkbox">Checkboxes (multi-select)</option>
            <option value="radio">Radio (single select)</option>
            <option value="dropdown">Dropdown</option>
            <option value="color">Colour swatches</option>
            <option value="range">Range slider</option>
          </Select>
        </Field>

        <Field label="Order">
          <Input
            name="order"
            type="number"
            min={0}
            defaultValue={group?.order ?? nextOrder ?? 0}
          />
        </Field>
      </div>

      {type === "range" && (
        <div className="grid grid-cols-3 gap-3 border-t border-line pt-3">
          <Field label="Min (₹)">
            <Input
              name="rangeMin"
              type="number"
              min={0}
              defaultValue={(group?.range?.min ?? 0) / 100}
            />
          </Field>
          <Field label="Max (₹)">
            <Input
              name="rangeMax"
              type="number"
              min={0}
              defaultValue={(group?.range?.max ?? 25000) / 100}
            />
          </Field>
          <Field label="Step (₹)">
            <Input
              name="rangeStep"
              type="number"
              min={1}
              defaultValue={(group?.range?.step ?? 50000) / 100}
            />
          </Field>
        </div>
      )}

      <fieldset className="border-t border-line pt-3">
        <legend className="mb-1.5 text-[10px] font-medium uppercase tracking-luxe text-green-900">
          Limit to categories
        </legend>
        <p className="mb-2 text-[10px] text-muted">
          Leave all unticked to show this filter everywhere.
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5">
          {categories.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-1.5">
              <Checkbox
                name="categoryIds"
                value={c.id}
                defaultChecked={group?.categoryIds.includes(c.id)}
              />
              <span className="text-[10px] text-ink-soft">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex gap-4">
          <label className="flex cursor-pointer items-center gap-1.5">
            <Checkbox name="visible" defaultChecked={group?.visible ?? true} />
            <span className="text-[10px] text-ink-soft">Visible</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <Checkbox name="collapsed" defaultChecked={group?.collapsed} />
            <span className="text-[10px] text-ink-soft">Start collapsed</span>
          </label>
        </div>

        <Button type="submit" size="sm" loading={pending}>
          {group ? "Save" : "Create Group"}
        </Button>
      </div>
    </form>
  );
}

export function FilterOptionForm({
  groupId,
  isColor,
  nextOrder,
}: {
  groupId: string;
  isColor: boolean;
  nextOrder: number;
}) {
  const [state, action, pending] = React.useActionState(
    saveFilterOptionAction,
    initial,
  );
  const formRef = React.useRef<HTMLFormElement>(null);

  // Clear the field after a successful add so several options can be typed in
  // a row without reaching for the mouse.
  React.useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="groupId" value={groupId} />
      <input type="hidden" name="order" value={nextOrder} />
      <input type="hidden" name="visible" value="on" />

      <Field label="Add option" error={state.fieldErrors?.label?.[0]} className="flex-1">
        <Input name="label" placeholder="e.g. Ruby" required />
      </Field>

      {isColor && (
        <Field label="Colour">
          <input
            name="colorHex"
            type="color"
            defaultValue="#c9a24d"
            aria-label="Option colour"
            className="h-10 w-12 cursor-pointer rounded-[2px] border border-line bg-beige-50 p-1"
          />
        </Field>
      )}

      <Button type="submit" size="md" variant="outline" loading={pending}>
        <Plus className="h-3 w-3" aria-hidden />
        Add
      </Button>
    </form>
  );
}
