"use client";

import {
  saveCategoryAction,
  saveCollectionAction,
  type ActionState,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";
import type { Category, Collection } from "@/types";
import { Check } from "lucide-react";
import * as React from "react";

const initial: ActionState = {};

export function CategoryForm({
  category,
  nextOrder,
}: {
  category?: Category;
  nextOrder?: number;
}) {
  const [state, action, pending] = React.useActionState(saveCategoryAction, initial);
  const err = (f: string) => state.fieldErrors?.[f]?.[0];

  return (
    <form action={action} className="flex flex-col gap-2.5">
      {category && <input type="hidden" name="id" value={category.id} />}

      {state.ok && (
        <p className="flex items-center gap-1.5 text-[10px] text-green-600">
          <Check className="h-3 w-3" aria-hidden />
          Saved.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Name" required error={err("name")}>
          <Input
            name="name"
            defaultValue={category?.name}
            required
            invalid={Boolean(err("name"))}
          />
        </Field>
        <Field label="Slug" error={err("slug")}>
          <Input
            name="slug"
            defaultValue={category?.slug}
            placeholder="auto"
            invalid={Boolean(err("slug"))}
          />
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          name="description"
          defaultValue={category?.description}
          className="min-h-16"
        />
      </Field>

      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Rail icon URL" hint="Square image">
          <Input name="icon" defaultValue={category?.icon} />
        </Field>
        <Field label="Banner URL">
          <Input name="image" defaultValue={category?.image} />
        </Field>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="flex items-end gap-3">
          <Field label="Order" className="w-20">
            <Input
              name="order"
              type="number"
              min={0}
              defaultValue={category?.order ?? nextOrder ?? 0}
            />
          </Field>
          <label className="flex h-10 cursor-pointer items-center gap-1.5">
            <Checkbox name="visible" defaultChecked={category?.visible ?? true} />
            <span className="text-[10px] text-ink-soft">Visible</span>
          </label>
        </div>

        <Button type="submit" size="sm" loading={pending}>
          {category ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}

export function CollectionForm({
  collection,
  nextOrder,
}: {
  collection?: Collection;
  nextOrder?: number;
}) {
  const [state, action, pending] = React.useActionState(saveCollectionAction, initial);
  const err = (f: string) => state.fieldErrors?.[f]?.[0];

  return (
    <form action={action} className="flex flex-col gap-2.5">
      {collection && <input type="hidden" name="id" value={collection.id} />}

      {state.ok && (
        <p className="flex items-center gap-1.5 text-[10px] text-green-600">
          <Check className="h-3 w-3" aria-hidden />
          Saved.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Name" required error={err("name")}>
          <Input
            name="name"
            defaultValue={collection?.name}
            required
            invalid={Boolean(err("name"))}
          />
        </Field>
        <Field label="Slug">
          <Input name="slug" defaultValue={collection?.slug} placeholder="auto" />
        </Field>
      </div>

      <Field label="Description">
        <Textarea
          name="description"
          defaultValue={collection?.description}
          className="min-h-16"
        />
      </Field>

      <Field label="Image URL">
        <Input name="image" defaultValue={collection?.image} />
      </Field>

      <div className="flex items-end justify-between gap-3">
        <div className="flex items-end gap-3">
          <Field label="Order" className="w-20">
            <Input
              name="order"
              type="number"
              min={0}
              defaultValue={collection?.order ?? nextOrder ?? 0}
            />
          </Field>
          <label className="flex h-10 cursor-pointer items-center gap-1.5">
            <Checkbox name="visible" defaultChecked={collection?.visible ?? true} />
            <span className="text-[10px] text-ink-soft">Visible</span>
          </label>
          <label className="flex h-10 cursor-pointer items-center gap-1.5">
            <Checkbox name="featured" defaultChecked={collection?.featured} />
            <span className="text-[10px] text-ink-soft">Featured</span>
          </label>
        </div>

        <Button type="submit" size="sm" loading={pending}>
          {collection ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}
