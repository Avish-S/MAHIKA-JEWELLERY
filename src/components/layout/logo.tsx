import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";

/**
 * Wordmark. Falls back to type when no logo has been uploaded in admin —
 * which is the state on a fresh install, so it has to look deliberate.
 */
export function Logo({
  name,
  logo,
  className,
  tone = "dark",
  size = "md",
}: {
  name: string;
  logo?: string;
  className?: string;
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: { title: "text-lg", sub: "text-[7px]", img: 120 },
    md: { title: "text-3xl sm:text-4xl", sub: "text-[9px]", img: 200 },
    lg: { title: "text-5xl", sub: "text-[11px]", img: 260 },
  }[size];

  const [first, ...rest] = name.split(" ");

  return (
    <Link
      href="/"
      aria-label={`${name} — home`}
      className={cn("group inline-flex flex-col items-center", className)}
    >
      {logo ? (
        <Image
          src={logo}
          alt={name}
          width={sizes.img}
          height={Math.round(sizes.img / 3)}
          className="h-auto w-auto"
          priority
        />
      ) : (
        <>
          <span
            className={cn(
              "font-display font-semibold leading-none tracking-luxe-wide",
              sizes.title,
              tone === "dark" ? "text-green-800" : "text-beige-100",
            )}
          >
            {first.toUpperCase()}
          </span>
          {rest.length > 0 && (
            <span
              className={cn(
                "mt-1 font-sans font-light uppercase tracking-luxe-wide",
                sizes.sub,
                tone === "dark" ? "text-green-700/80" : "text-beige-300/80",
              )}
            >
              {rest.join(" ")}
            </span>
          )}
        </>
      )}
    </Link>
  );
}
