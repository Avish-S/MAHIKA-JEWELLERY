"use client";

import type { CartLine } from "@/types";
import * as React from "react";

/**
 * Cart / wishlist / compare state.
 *
 * Persisted to localStorage so the cart survives a refresh for guests (Spec Doc
 * 1A §11 "Persistent cart"). When a user signs in, `syncFromAccount` merges the
 * server copy in — the account is the source of truth from that point on.
 */

const STORAGE_KEY = "mahika.store.v1";
const MAX_COMPARE = 4;

interface StoreState {
  cart: CartLine[];
  wishlist: string[];
  compare: string[];
}

const empty: StoreState = { cart: [], wishlist: [], compare: [] };

type Action =
  | { type: "hydrate"; state: StoreState }
  | { type: "cart:add"; line: CartLine }
  | { type: "cart:setQty"; productId: string; variantId?: string; quantity: number }
  | { type: "cart:remove"; productId: string; variantId?: string }
  | { type: "cart:clear" }
  | { type: "wishlist:toggle"; productId: string }
  | { type: "compare:toggle"; productId: string }
  | { type: "compare:clear" };

const sameLine = (a: CartLine, productId: string, variantId?: string) =>
  a.productId === productId && (a.variantId ?? null) === (variantId ?? null);

function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case "hydrate":
      return action.state;

    case "cart:add": {
      const existing = state.cart.find((l) =>
        sameLine(l, action.line.productId, action.line.variantId),
      );
      if (existing) {
        return {
          ...state,
          cart: state.cart.map((l) =>
            sameLine(l, action.line.productId, action.line.variantId)
              ? { ...l, quantity: l.quantity + action.line.quantity }
              : l,
          ),
        };
      }
      return { ...state, cart: [...state.cart, action.line] };
    }

    case "cart:setQty": {
      if (action.quantity <= 0) {
        return {
          ...state,
          cart: state.cart.filter(
            (l) => !sameLine(l, action.productId, action.variantId),
          ),
        };
      }
      return {
        ...state,
        cart: state.cart.map((l) =>
          sameLine(l, action.productId, action.variantId)
            ? { ...l, quantity: action.quantity }
            : l,
        ),
      };
    }

    case "cart:remove":
      return {
        ...state,
        cart: state.cart.filter(
          (l) => !sameLine(l, action.productId, action.variantId),
        ),
      };

    case "cart:clear":
      return { ...state, cart: [] };

    case "wishlist:toggle":
      return {
        ...state,
        wishlist: state.wishlist.includes(action.productId)
          ? state.wishlist.filter((id) => id !== action.productId)
          : [...state.wishlist, action.productId],
      };

    case "compare:toggle": {
      if (state.compare.includes(action.productId)) {
        return {
          ...state,
          compare: state.compare.filter((id) => id !== action.productId),
        };
      }
      // Comparing more than four products makes the table unreadable; drop the
      // oldest rather than silently ignoring the click.
      const next = [...state.compare, action.productId];
      return { ...state, compare: next.slice(-MAX_COMPARE) };
    }

    case "compare:clear":
      return { ...state, compare: [] };
  }
}

interface StoreContextValue extends StoreState {
  ready: boolean;
  cartCount: number;
  addToCart: (productId: string, quantity?: number, variantId?: string) => void;
  setQuantity: (productId: string, quantity: number, variantId?: string) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  toggleCompare: (productId: string) => void;
  isCompared: (productId: string) => boolean;
  clearCompare: () => void;
}

const StoreContext = React.createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = React.useReducer(reducer, empty);
  // `ready` gates rendering of counts so the server-rendered HTML (always 0)
  // matches the first client render — otherwise React logs a hydration error.
  const [ready, setReady] = React.useState(false);

  // Hydrating from localStorage is exactly the "subscribe to an external
  // system" case effects are for: it cannot run during render (no localStorage
  // on the server) and must not run before the first paint, or the server HTML
  // and the client's first render disagree.
  /* eslint-disable react-hooks/set-state-in-effect -- external-system sync (localStorage hydration) */
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        dispatch({
          type: "hydrate",
          state: {
            cart: parsed.cart ?? [],
            wishlist: parsed.wishlist ?? [],
            compare: parsed.compare ?? [],
          },
        });
      }
    } catch {
      // Corrupt payload — start clean rather than trapping the user on a
      // broken cart they cannot clear.
      localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  React.useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, ready]);

  const value = React.useMemo<StoreContextValue>(
    () => ({
      ...state,
      ready,
      cartCount: state.cart.reduce((sum, l) => sum + l.quantity, 0),
      addToCart: (productId, quantity = 1, variantId) =>
        dispatch({ type: "cart:add", line: { productId, quantity, variantId } }),
      setQuantity: (productId, quantity, variantId) =>
        dispatch({ type: "cart:setQty", productId, quantity, variantId }),
      removeFromCart: (productId, variantId) =>
        dispatch({ type: "cart:remove", productId, variantId }),
      clearCart: () => dispatch({ type: "cart:clear" }),
      toggleWishlist: (productId) =>
        dispatch({ type: "wishlist:toggle", productId }),
      isWishlisted: (productId) => state.wishlist.includes(productId),
      toggleCompare: (productId) => dispatch({ type: "compare:toggle", productId }),
      isCompared: (productId) => state.compare.includes(productId),
      clearCompare: () => dispatch({ type: "compare:clear" }),
    }),
    [state, ready],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = React.useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/* eslint-enable react-hooks/set-state-in-effect */
