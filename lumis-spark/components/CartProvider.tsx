"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { browserClient } from "@/lib/supabase/client";

export type CartItem = { variant_id: string; quantity: number; name: string; price: number; slug: string; image: string | null; option: string };
type Cart = {
  items: CartItem[]; ready: boolean; count: number; subtotal: number;
  add: (i: CartItem) => void; setQty: (id: string, q: number) => void; remove: (id: string) => void; clear: () => void;
};
const Ctx = createContext<Cart | null>(null);
const KEY = "lumi-cart";
export const useCart = () => useContext(Ctx)!;

export function CartProvider({ children, userId }: { children: ReactNode; userId: string | null }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const cartId = useRef<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // Load the browser cart and, for signed-in customers, merge in the one saved in the database.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let local: CartItem[] = [];
      let owner: string | null = null;
      try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); local = s.items || []; owner = s.owner ?? null; } catch {}
      if (owner && owner !== userId) local = []; // never carry one customer's cart to another
      cartId.current = null;
      if (userId) {
        const db = browserClient();
        const { data: cart } = await db.from("carts").upsert({ user_id: userId }, { onConflict: "user_id" }).select("id").single();
        if (cart) {
          cartId.current = cart.id;
          const { data } = await db.from("cart_items")
            .select("variant_id,quantity,product_variants(size,color,products(name,price,slug,product_images(url,position)))")
            .eq("cart_id", cart.id);
          for (const row of (data ?? []) as any[]) {
            const v = row.product_variants, p = v?.products;
            if (!p || local.some((i) => i.variant_id === row.variant_id)) continue;
            const image = [...p.product_images].sort((a: any, b: any) => a.position - b.position)[0]?.url ?? null;
            local.push({ variant_id: row.variant_id, quantity: row.quantity, name: p.name, price: Number(p.price), slug: p.slug, image, option: [v.size, v.color].filter(Boolean).join(" / ") });
          }
        }
      }
      if (!cancelled) { setItems(local); setReady(true); }
    })();
    return () => { cancelled = true; };
  }, [userId]);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ owner: userId, items })); } catch {}
    const id = cartId.current;
    if (!id) return;
    queue.current = queue.current.then(async () => {
      const db = browserClient();
      await db.from("cart_items").delete().eq("cart_id", id);
      if (items.length) await db.from("cart_items").insert(items.map((i) => ({ cart_id: id, variant_id: i.variant_id, quantity: i.quantity })));
    }).catch(() => {});
  }, [items, ready, userId]);

  const clamp = (q: number) => Math.max(1, Math.min(50, Math.floor(q) || 1));
  const value: Cart = {
    items, ready,
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: items.reduce((n, i) => n + i.quantity * i.price, 0),
    add: (item) => setItems((list) => list.some((i) => i.variant_id === item.variant_id)
      ? list.map((i) => (i.variant_id === item.variant_id ? { ...item, quantity: clamp(i.quantity + item.quantity) } : i))
      : [...list, { ...item, quantity: clamp(item.quantity) }]),
    setQty: (id, q) => setItems((list) => list.map((i) => (i.variant_id === id ? { ...i, quantity: clamp(q) } : i))),
    remove: (id) => setItems((list) => list.filter((i) => i.variant_id !== id)),
    clear: () => setItems([]),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
