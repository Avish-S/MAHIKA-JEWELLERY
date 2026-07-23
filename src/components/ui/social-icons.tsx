import type { SVGProps } from "react";

/**
 * Brand marks, inlined.
 *
 * lucide-react v1 removed every brand icon for trademark reasons, so these are
 * hand-maintained. Keep them stroke-based and on a 24×24 grid so they sit at
 * the same optical weight as the lucide icons used elsewhere.
 */

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/**
 * The Google "G" in its official four colours. Unlike the others this is filled
 * multi-path (not stroke) — the mark is only recognisable in full colour, and
 * it sits next to the "Continue with Google" label, so it must read correctly.
 */
export function GoogleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" {...props} aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06L5.84 9.9C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

export function InstagramIcon(props: IconProps) {
  return (
    <svg {...base} {...props} aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

/**
 * Filled rather than stroked: the "f" is a dense glyph and the stroked outline
 * collapses into a blob below ~16px, which is the size it actually ships at.
 */
export function FacebookIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props} aria-hidden>
      <path d="M14 8.5V11h3l-.5 3H14v7h-3v-7H8.5v-3H11V8a4 4 0 0 1 4-4h2.5v3H15.5a1.5 1.5 0 0 0-1.5 1.5z" />
    </svg>
  );
}

export function YoutubeIcon(props: IconProps) {
  return (
    <svg {...base} {...props} aria-hidden>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </svg>
  );
}

export function PinterestIcon(props: IconProps) {
  return (
    <svg {...base} {...props} aria-hidden>
      <circle cx="12" cy="12" r="10" />
      {/* Stylised "P" with the descending tail, at lucide's stroke weight. */}
      <path d="M9 18.5 12 7.5" />
      <path d="M9.8 13.2a3.2 3.2 0 1 0 3-4.7 4.2 4.2 0 0 0-4.3 4.2c0 1.2.5 2 1.1 2.4" />
    </svg>
  );
}

export function WhatsappIcon(props: IconProps) {
  return (
    <svg {...base} {...props} aria-hidden>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z" />
      <path d="M9 9.5c0 2.5 2 4.5 4.5 4.5l1-1.2 1.5.8c-.4 1-1.4 1.5-2.5 1.4A6 6 0 0 1 8 9.5c-.1-1.1.4-2.1 1.4-2.5l.8 1.5z" />
    </svg>
  );
}

export const socialIcons = {
  instagram: InstagramIcon,
  facebook: FacebookIcon,
  youtube: YoutubeIcon,
  pinterest: PinterestIcon,
  whatsapp: WhatsappIcon,
} as const;
