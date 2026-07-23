import { cn, formatDate } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types";
import { Check, Package, Truck, MapPin, Home, X } from "lucide-react";

/** Placed → Packed → Shipped → Out for Delivery → Delivered (Spec Doc 2A). */
const STEPS: { status: OrderStatus; label: string; icon: typeof Check }[] = [
  { status: "confirmed", label: "Order Placed", icon: Check },
  { status: "packed", label: "Packed", icon: Package },
  { status: "shipped", label: "Shipped", icon: Truck },
  { status: "out_for_delivery", label: "Out for Delivery", icon: MapPin },
  { status: "delivered", label: "Delivered", icon: Home },
];

export function OrderTimeline({ order }: { order: Order }) {
  // Cancelled and returned aren't points on the happy path — showing a
  // half-lit progress bar for them would misrepresent what happened.
  if (order.status === "cancelled" || order.status === "returned") {
    const event = order.timeline.at(-1);
    return (
      <div className="flex items-center gap-3 border border-line bg-beige-50 p-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[--color-danger]/10">
          <X className="h-4 w-4 text-[--color-danger]" aria-hidden />
        </span>
        <div>
          <p className="text-xs font-medium capitalize text-green-900">
            Order {order.status}
          </p>
          {event && (
            <p className="text-[10px] text-muted">
              {formatDate(event.at)}
              {event.note ? ` · ${event.note}` : ""}
            </p>
          )}
        </div>
      </div>
    );
  }

  const currentIndex = STEPS.findIndex((s) => s.status === order.status);
  const reached = (i: number) => i <= currentIndex;

  const eventFor = (status: OrderStatus) =>
    order.timeline.find((e) => e.status === status);

  return (
    <ol className="flex flex-col gap-0 sm:flex-row sm:gap-0">
      {STEPS.map((step, i) => {
        const done = reached(i);
        const event = eventFor(step.status);
        const isCurrent = i === currentIndex;

        return (
          <li key={step.status} className="relative flex flex-1 gap-3 sm:flex-col sm:gap-2">
            {/* Connector */}
            {i < STEPS.length - 1 && (
              <span
                className={cn(
                  "absolute bg-line",
                  "left-3.5 top-8 h-[calc(100%-1rem)] w-px sm:left-auto sm:top-3.5 sm:h-px sm:w-full sm:translate-x-1/2",
                  reached(i + 1) && "bg-green-600",
                )}
                aria-hidden
              />
            )}

            <span
              className={cn(
                "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                done
                  ? "border-green-600 bg-green-600 text-beige-50"
                  : "border-line bg-beige-50 text-muted",
                isCurrent && "ring-4 ring-green-600/15",
              )}
            >
              <step.icon className="h-3 w-3" strokeWidth={2} aria-hidden />
            </span>

            <span className="pb-6 sm:pb-0">
              <span
                className={cn(
                  "block text-[10px] font-medium uppercase tracking-luxe",
                  done ? "text-green-900" : "text-muted",
                )}
              >
                {step.label}
              </span>
              {event && (
                <span className="block text-[10px] text-muted">
                  {formatDate(event.at)}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
