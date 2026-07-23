import { cn } from "@/lib/utils";
import * as React from "react";

/**
 * Minimal `asChild` implementation: merges props onto a single React element
 * child instead of rendering a wrapper. Avoids pulling in all of Radix just to
 * render a <Link> that looks like a <Button>.
 */
export function Slot({
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }) {
  if (!React.isValidElement(children)) return null;

  const child = children as React.ReactElement<Record<string, unknown>>;
  const childProps = child.props;

  return React.cloneElement(child, {
    ...props,
    ...childProps,
    className: cn(props.className, childProps.className as string | undefined),
    style: {
      ...(props.style ?? {}),
      ...((childProps.style as React.CSSProperties) ?? {}),
    },
  });
}
