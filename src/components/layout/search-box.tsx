"use client";

import { cn, formatINR } from "@/lib/utils";
import { Loader2, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

interface Suggestion {
  id: string;
  title: string;
  slug: string;
  price: number;
  image: string;
  category: string;
}

/**
 * Debounced autocomplete with thumbnails (Spec Doc 1A §10).
 * Keyboard: ↑/↓ to move, Enter to open, Escape to dismiss.
 */
export function SearchBox({
  placeholder = "Search for jewellery...",
  className,
}: {
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const [term, setTerm] = React.useState("");
  const [results, setResults] = React.useState<Suggestion[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [active, setActive] = React.useState(-1);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Debounce (250ms) and abort in-flight requests so a fast typist never sees
  // an older response overwrite a newer one. Querying the server is an
  // external-system sync, which is what effects are for.
  /* eslint-disable react-hooks/set-state-in-effect -- external-system sync (server fetch) */
  React.useEffect(() => {
    const q = term.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as { results: Suggestion[] };
        setResults(data.results);
        setActive(-1);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  React.useEffect(() => {
    function onClickAway(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickAway);
    return () => document.removeEventListener("mousedown", onClickAway);
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (active >= 0 && results[active]) {
      router.push(`/product/${results[active].slug}`);
    } else if (term.trim()) {
      router.push(`/catalogue?q=${encodeURIComponent(term.trim())}`);
    }
    setOpen(false);
    inputRef.current?.blur();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
      setOpen(true);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const showPanel = open && term.trim().length >= 2;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <form onSubmit={submit} role="search">
        <label htmlFor="site-search" className="sr-only">
          Search for jewellery
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id="site-search"
            type="search"
            value={term}
            placeholder={placeholder}
            onChange={(e) => {
              setTerm(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            role="combobox"
            aria-expanded={showPanel}
            aria-controls="search-suggestions"
            aria-autocomplete="list"
            className={cn(
              "w-full rounded-[2px] border border-beige-400/70 bg-beige-50 py-2 pl-3 pr-9",
              "text-xs text-ink placeholder:text-muted/70",
              "outline-none transition-colors focus:border-green-700",
              "[&::-webkit-search-cancel-button]:hidden",
            )}
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-0 top-0 flex h-full w-9 cursor-pointer items-center justify-center text-green-800 transition-opacity hover:opacity-70"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </form>

      {showPanel && (
        <div
          id="search-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden border border-line bg-beige-50 shadow-pop animate-fade-in"
        >
          {results.length === 0 && !loading ? (
            <p className="px-4 py-6 text-center text-xs text-muted">
              No jewellery matches{" "}
              <span className="text-green-900">“{term}”</span>
            </p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {results.map((r, i) => (
                <li key={r.id}>
                  <Link
                    href={`/product/${r.slug}`}
                    role="option"
                    aria-selected={i === active}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActive(i)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 transition-colors",
                      i === active ? "bg-beige-200" : "hover:bg-beige-100",
                    )}
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden bg-beige-300">
                      {r.image && (
                        <Image
                          src={r.image}
                          alt=""
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs text-green-900">
                        {r.title}
                      </span>
                      <span className="block text-[10px] uppercase tracking-luxe text-muted">
                        {r.category}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-green-800">
                      {formatINR(r.price)}
                    </span>
                  </Link>
                </li>
              ))}
              <li className="border-t border-line">
                <button
                  type="button"
                  onClick={submit}
                  className="w-full cursor-pointer px-3 py-2.5 text-center text-[10px] font-medium uppercase tracking-luxe text-green-800 transition-colors hover:bg-beige-100"
                >
                  View all results for “{term}”
                </button>
              </li>
            </ul>
          )}
        </div>
      )}

      {term && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setTerm("");
            setResults([]);
            inputRef.current?.focus();
          }}
          className="absolute right-9 top-1/2 -translate-y-1/2 cursor-pointer text-muted transition-colors hover:text-green-800"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

/* eslint-enable react-hooks/set-state-in-effect */
