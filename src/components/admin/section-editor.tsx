"use client";

import { saveSectionConfigAction, type ActionState } from "@/app/actions/admin";
import { Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/input";
import { ImageInput } from "@/components/admin/image-input";
import { iconNames } from "@/components/ui/icon";
import type { HomepageSection } from "@/types";
import { AlertCircle, Check, Plus, Trash2 } from "lucide-react";
import * as React from "react";

const initial: ActionState = {};

/**
 * Section editor.
 *
 * Repeating blocks (slides, badges, tiles, testimonials) get a real repeater UI
 * so the owner never touches JSON. The raw JSON is still exposed at the bottom
 * as an escape hatch for anything the form doesn't cover — it is the same
 * document either way, and it is what actually gets submitted.
 */

type Row = Record<string, unknown>;

const SCHEMAS: Record<
  string,
  { key: string; label: string; fields: { name: string; label: string; type?: string }[] }
> = {
  hero: {
    key: "slides",
    label: "Slides",
    fields: [
      { name: "image", label: "Slide image", type: "image" },
      { name: "title", label: "Title" },
      { name: "subtitle", label: "Subtitle" },
      { name: "body", label: "Body", type: "textarea" },
      { name: "imageAlt", label: "Image alt text (accessibility)" },
      { name: "ctaLabel", label: "Button label" },
      { name: "ctaHref", label: "Button link" },
    ],
  },
  trust_badges: {
    key: "badges",
    label: "Badges",
    fields: [
      { name: "icon", label: "Icon", type: "icon" },
      { name: "title", label: "Title" },
      { name: "subtitle", label: "Subtitle" },
    ],
  },
  feature_strip: {
    key: "features",
    label: "Features",
    fields: [
      { name: "icon", label: "Icon", type: "icon" },
      { name: "title", label: "Title" },
      { name: "subtitle", label: "Subtitle" },
    ],
  },
  promo_tiles: {
    key: "tiles",
    label: "Tiles",
    fields: [
      { name: "image", label: "Tile image", type: "image" },
      { name: "title", label: "Title" },
      { name: "subtitle", label: "Subtitle" },
      { name: "imageAlt", label: "Image alt text (accessibility)" },
      { name: "ctaLabel", label: "Link label" },
      { name: "ctaHref", label: "Link href" },
    ],
  },
  testimonials: {
    key: "items",
    label: "Testimonials",
    fields: [
      { name: "name", label: "Customer name" },
      { name: "location", label: "Location" },
      { name: "rating", label: "Rating (1–5)", type: "number" },
      { name: "quote", label: "Quote", type: "textarea" },
    ],
  },
};

export function SectionEditor({ section }: { section: HomepageSection }) {
  const [state, action, pending] = React.useActionState(
    saveSectionConfigAction,
    initial,
  );

  const [config, setConfig] = React.useState<Record<string, unknown>>(
    section.config ?? {},
  );

  const schema = SCHEMAS[section.type];
  const rows = (schema ? ((config[schema.key] as Row[]) ?? []) : []) as Row[];

  const setRows = (next: Row[]) =>
    setConfig((c) => ({ ...c, [schema.key]: next }));

  const setField = (key: string, value: unknown) =>
    setConfig((c) => ({ ...c, [key]: value }));

  function addRow() {
    const row: Row = { id: `${schema.key}_${Date.now().toString(36)}` };
    for (const f of schema.fields) row[f.name] = f.type === "number" ? 5 : "";
    setRows([...rows, row]);
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={section.id} />
      <input type="hidden" name="config" value={JSON.stringify(config)} />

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
          Section saved — the storefront is updated.
        </p>
      )}

      <Panel title="Section">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto]">
          <Field label="Name (admin only)" htmlFor="name">
            <Input id="name" name="name" defaultValue={section.name} />
          </Field>
          <Field label="Visible" htmlFor="visible">
            <label className="flex h-10 cursor-pointer items-center gap-2">
              <Checkbox
                id="visible"
                name="visible"
                defaultChecked={section.visible}
              />
              <span className="text-[11px] text-ink-soft">Show on the homepage</span>
            </label>
          </Field>
        </div>
      </Panel>

      {/* Repeating content */}
      {schema && (
        <Panel
          title={schema.label}
          actions={
            <Button type="button" size="sm" variant="outline" onClick={addRow}>
              <Plus className="h-3 w-3" aria-hidden />
              Add {schema.label.toLowerCase().replace(/s$/, "")}
            </Button>
          }
        >
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-muted">
              Nothing here yet. Add your first {schema.label.toLowerCase().replace(/s$/, "")}.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {rows.map((row, i) => (
                <li key={String(row.id ?? i)} className="border border-line bg-beige-100 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[10px] font-medium uppercase tracking-luxe text-muted">
                      #{i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRows(rows.filter((_, j) => j !== i))}
                      aria-label={`Remove item ${i + 1}`}
                      className="cursor-pointer p-1 text-muted transition-colors hover:text-[--color-danger]"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {schema.fields.map((field) => {
                      const value = String(row[field.name] ?? "");
                      const update = (v: string | number) =>
                        setRows(
                          rows.map((r, j) =>
                            j === i ? { ...r, [field.name]: v } : r,
                          ),
                        );

                      if (field.type === "image") {
                        return (
                          <Field
                            key={field.name}
                            label={field.label}
                            className="sm:col-span-2"
                          >
                            <ImageInput
                              value={value}
                              onChange={(v) => update(v)}
                              alt={String(row.imageAlt ?? "")}
                            />
                          </Field>
                        );
                      }

                      if (field.type === "icon") {
                        return (
                          <Field key={field.name} label={field.label}>
                            <select
                              value={value}
                              onChange={(e) => update(e.target.value)}
                              className="w-full cursor-pointer rounded-[2px] border border-line bg-beige-50 px-3 py-2.5 text-sm text-ink outline-none focus:border-green-700"
                            >
                              <option value="">Choose an icon</option>
                              {iconNames.map((n) => (
                                <option key={n} value={n}>
                                  {n}
                                </option>
                              ))}
                            </select>
                          </Field>
                        );
                      }

                      if (field.type === "textarea") {
                        return (
                          <Field
                            key={field.name}
                            label={field.label}
                            className="sm:col-span-2"
                          >
                            <Textarea
                              value={value}
                              onChange={(e) => update(e.target.value)}
                              className="min-h-20"
                            />
                          </Field>
                        );
                      }

                      return (
                        <Field key={field.name} label={field.label}>
                          <Input
                            type={field.type ?? "text"}
                            value={value}
                            onChange={(e) =>
                              update(
                                field.type === "number"
                                  ? Number(e.target.value)
                                  : e.target.value,
                              )
                            }
                          />
                        </Field>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {/* Simple scalar sections */}
      {["newsletter", "rich_text", "product_grid", "category_rail"].includes(
        section.type,
      ) && (
        <Panel title="Content">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {section.type !== "category_rail" && (
              <>
                <Field label="Title">
                  <Input
                    value={String(config.title ?? "")}
                    onChange={(e) => setField("title", e.target.value)}
                  />
                </Field>
                <Field label="Eyebrow">
                  <Input
                    value={String(config.eyebrow ?? "")}
                    onChange={(e) => setField("eyebrow", e.target.value)}
                  />
                </Field>
                <Field label="Body" className="sm:col-span-2">
                  <Textarea
                    value={String(config.body ?? "")}
                    onChange={(e) => setField("body", e.target.value)}
                  />
                </Field>
              </>
            )}

            {section.type === "newsletter" && (
              <>
                <Field label="Button label">
                  <Input
                    value={String(config.ctaLabel ?? "")}
                    onChange={(e) => setField("ctaLabel", e.target.value)}
                  />
                </Field>
                <Field label="Input placeholder">
                  <Input
                    value={String(config.placeholder ?? "")}
                    onChange={(e) => setField("placeholder", e.target.value)}
                  />
                </Field>
              </>
            )}

            {section.type === "product_grid" && (
              <>
                <Field label="Source" hint="Which products this grid shows">
                  <select
                    value={String(config.source ?? "all")}
                    onChange={(e) => setField("source", e.target.value)}
                    className="w-full cursor-pointer rounded-[2px] border border-line bg-beige-50 px-3 py-2.5 text-sm outline-none focus:border-green-700"
                  >
                    <option value="all">All products</option>
                    <option value="featured">Featured only</option>
                    <option value="new">New arrivals</option>
                    <option value="best_sellers">Best sellers</option>
                  </select>
                </Field>
                <Field label="Products per page">
                  <Input
                    type="number"
                    min={4}
                    max={48}
                    value={Number(config.perPage ?? 12)}
                    onChange={(e) => setField("perPage", Number(e.target.value))}
                  />
                </Field>
                <label className="flex cursor-pointer items-center gap-2">
                  <Checkbox
                    checked={config.showFilters !== false}
                    onChange={(e) => setField("showFilters", e.target.checked)}
                  />
                  <span className="text-[11px] text-ink-soft">
                    Show the filter sidebar
                  </span>
                </label>
              </>
            )}

            {section.type === "category_rail" && (
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={config.showAll !== false}
                  onChange={(e) => setField("showAll", e.target.checked)}
                />
                <span className="text-[11px] text-ink-soft">
                  Show every visible category
                </span>
              </label>
            )}
          </div>
        </Panel>
      )}

      <Panel
        title="Raw configuration"
        description="Escape hatch — edits here are what gets saved."
      >
        <Textarea
          value={JSON.stringify(config, null, 2)}
          onChange={(e) => {
            try {
              setConfig(JSON.parse(e.target.value));
            } catch {
              // Ignore intermediate invalid JSON while the user is typing; the
              // action re-validates on submit and reports a real error.
            }
          }}
          className="min-h-48 font-mono text-[10px]"
          spellCheck={false}
        />
      </Panel>

      <div className="sticky bottom-0 flex justify-end border-t border-line bg-beige-100/95 px-4 py-3 backdrop-blur-sm">
        <Button type="submit" loading={pending} size="lg">
          Save Section
        </Button>
      </div>
    </form>
  );
}
