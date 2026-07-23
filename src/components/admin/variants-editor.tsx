"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Variant } from "@/types";
import { Plus, X } from "lucide-react";
import * as React from "react";

/**
 * Variant editor (Spec Doc 1B §Product Management — "variants").
 *
 * A row is one purchasable option (e.g. Size · 16 inch) with its own SKU, stock
 * and a price delta applied on top of the base price. The whole set is
 * serialised to a single hidden JSON field the save action parses — price
 * deltas are entered in rupees here and converted to paise server-side.
 */

interface EditableVariant {
  id: string;
  name: string;
  value: string;
  sku: string;
  priceDeltaRupees: number;
  stock: number;
}

function toEditable(v: Variant): EditableVariant {
  return {
    id: v.id,
    name: v.name,
    value: v.value,
    sku: v.sku,
    priceDeltaRupees: v.priceDelta / 100,
    stock: v.stock,
  };
}

export function VariantsEditor({ initial }: { initial: Variant[] }) {
  const [rows, setRows] = React.useState<EditableVariant[]>(
    initial.map(toEditable),
  );

  function add() {
    setRows((r) => [
      ...r,
      {
        id: `var_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        value: "",
        sku: "",
        priceDeltaRupees: 0,
        stock: 0,
      },
    ]);
  }

  function update<K extends keyof EditableVariant>(
    i: number,
    key: K,
    val: EditableVariant[K],
  ) {
    setRows((r) => r.map((row, j) => (j === i ? { ...row, [key]: val } : row)));
  }

  // The action reads this. Only rows with both a name and value are kept, so a
  // blank row left behind never becomes a phantom variant.
  const serialised = JSON.stringify(
    rows
      .filter((r) => r.name.trim() && r.value.trim())
      .map((r) => ({
        id: r.id,
        name: r.name.trim(),
        value: r.value.trim(),
        sku: r.sku.trim(),
        priceDelta: Math.round(Number(r.priceDeltaRupees || 0) * 100),
        stock: Math.max(0, Math.floor(Number(r.stock) || 0)),
      })),
  );

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="variants" value={serialised} />

      <p className="text-[10px] leading-relaxed text-muted">
        Optional. Add variants only for products that come in options (a length,
        a size). Each has its own stock; the price delta is added to the base
        price. Leave empty for a single-option product.
      </p>

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="py-1.5 pr-2 text-[9px] font-semibold uppercase tracking-luxe text-muted">
                  Option name
                </th>
                <th className="py-1.5 pr-2 text-[9px] font-semibold uppercase tracking-luxe text-muted">
                  Value
                </th>
                <th className="py-1.5 pr-2 text-[9px] font-semibold uppercase tracking-luxe text-muted">
                  SKU
                </th>
                <th className="py-1.5 pr-2 text-[9px] font-semibold uppercase tracking-luxe text-muted">
                  ± Price (₹)
                </th>
                <th className="py-1.5 pr-2 text-[9px] font-semibold uppercase tracking-luxe text-muted">
                  Stock
                </th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row.id} className="border-b border-line/60">
                  <td className="py-1.5 pr-2">
                    <Input
                      value={row.name}
                      onChange={(e) => update(i, "name", e.target.value)}
                      placeholder="Length"
                      aria-label={`Variant ${i + 1} option name`}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input
                      value={row.value}
                      onChange={(e) => update(i, "value", e.target.value)}
                      placeholder="16 inch"
                      aria-label={`Variant ${i + 1} value`}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input
                      value={row.sku}
                      onChange={(e) => update(i, "sku", e.target.value)}
                      placeholder="MHK-0001-16"
                      aria-label={`Variant ${i + 1} SKU`}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input
                      type="number"
                      step="0.01"
                      value={row.priceDeltaRupees}
                      onChange={(e) =>
                        update(i, "priceDeltaRupees", Number(e.target.value))
                      }
                      aria-label={`Variant ${i + 1} price delta`}
                    />
                  </td>
                  <td className="py-1.5 pr-2">
                    <Input
                      type="number"
                      min="0"
                      value={row.stock}
                      onChange={(e) => update(i, "stock", Number(e.target.value))}
                      aria-label={`Variant ${i + 1} stock`}
                    />
                  </td>
                  <td className="py-1.5">
                    <button
                      type="button"
                      onClick={() => setRows((r) => r.filter((_, j) => j !== i))}
                      aria-label={`Remove variant ${i + 1}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
                    >
                      <X className="h-3 w-3" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Button type="button" variant="outline" size="sm" onClick={add} className="self-start">
        <Plus className="h-3 w-3" aria-hidden />
        Add variant
      </Button>
    </div>
  );
}
