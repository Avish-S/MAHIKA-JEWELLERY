import {
  Award,
  BadgeCheck,
  Gem,
  Gift,
  Globe,
  Headphones,
  Heart,
  Lock,
  Percent,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * Icons are stored in the CMS as plain strings so the owner can pick one from a
 * dropdown. This registry is the allow-list — an unknown or removed name falls
 * back to a neutral icon rather than crashing the page.
 */
export const iconRegistry = {
  gem: Gem,
  "badge-check": BadgeCheck,
  lock: Lock,
  globe: Globe,
  truck: Truck,
  "rotate-ccw": RotateCcw,
  percent: Percent,
  headphones: Headphones,
  shield: Shield,
  award: Award,
  sparkles: Sparkles,
  heart: Heart,
  star: Star,
  gift: Gift,
  wallet: Wallet,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof iconRegistry;

/** Names offered in the admin icon picker. */
export const iconNames = Object.keys(iconRegistry) as IconName[];

export function Icon({
  name,
  className,
  strokeWidth = 1.25,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Component = iconRegistry[name as IconName] ?? Sparkles;
  return <Component className={className} strokeWidth={strokeWidth} aria-hidden />;
}
