"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/server";
import { slugify } from "@/lib/format";
import type { State } from "./shop";

// Every action re-checks the admin role; Row Level Security enforces it again in the database.
const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const num = (f: FormData, k: string) => (str(f, k) === "" ? null : Number(str(f, k)));
const done = (error: { message: string } | null, message = "Saved."): State => {
  revalidatePath("/admin", "layout");
  return error ? { error: error.message } : { message };
};

type VariantRow = { id?: string; size: string; color: string; quantity: number; was?: number; low: number };

export async function saveProduct(_: State, form: FormData): Promise<State> {
  const { db } = await requireAdmin();
  const id = str(form, "id", 40);
  const name = str(form, "name", 160);
  const row = {
    name, slug: slugify(str(form, "slug", 80) || name), category_id: str(form, "category_id", 40),
    description: str(form, "description", 5000), price: num(form, "price"), compare_at_price: num(form, "compare_at_price"),
    is_published: form.has("is_published"), is_featured: form.has("is_featured"),
  };
  let variants: VariantRow[];
  try { variants = JSON.parse(str(form, "variants", 50000)); } catch { return { error: "Check the size/colour rows." }; }
  if (!variants.length) return { error: "Keep at least one stock row (leave size and colour blank if not needed)." };
  if (variants.some((v) => !Number.isInteger(v.quantity) || v.quantity < 0 || !Number.isInteger(v.low) || v.low < 0)) return { error: "Stock numbers must be whole numbers, 0 or more." };
  const keys = variants.map((v) => `${v.size.trim()}|${v.color.trim()}`.toLowerCase());
  if (new Set(keys).size !== keys.length) return { error: "Two rows have the same size and colour." };

  const res = id ? await db.from("products").update(row).eq("id", id).select("id").single()
    : await db.from("products").insert(row).select("id").single();
  if (res.error) return { error: res.error.code === "23505" ? "Another product already uses that web address (slug)." : res.error.message };
  const productId = res.data.id;

  const keep = variants.map((v) => v.id).filter(Boolean) as string[];
  let removal = db.from("product_variants").delete().eq("product_id", productId);
  if (keep.length) removal = removal.not("id", "in", `(${keep.join(",")})`);
  const removed = await removal;
  if (removed.error) return { error: removed.error.message };

  let stockChanged = false;
  for (const v of variants) {
    const values = { size: v.size.trim() || null, color: v.color.trim() || null };
    const saved = v.id ? await db.from("product_variants").update(values).eq("id", v.id).select("id").single()
      : await db.from("product_variants").insert({ ...values, product_id: productId }).select("id").single();
    if (saved.error) return { error: saved.error.message };
    await db.from("inventory").update({ low_stock_threshold: v.low }).eq("variant_id", saved.data.id);
    if (!v.id || v.quantity !== v.was) {
      // Only overwrite stock the admin actually changed, and only if no sale happened meanwhile.
      let q = db.from("inventory").update({ quantity: v.quantity }).eq("variant_id", saved.data.id);
      if (v.id) q = q.eq("quantity", v.was ?? 0);
      const { data } = await q.select("id");
      if (!data?.length) stockChanged = true;
    }
  }
  revalidatePath("/admin", "layout");
  if (stockChanged) return { error: "Saved, but stock changed while you were editing (probably a sale). Reload and set stock again." };
  if (!id) redirect(`/admin/products/${productId}`);
  return { message: "Product saved." };
}

export async function deleteProduct(form: FormData) {
  const { db } = await requireAdmin();
  const id = str(form, "id", 40);
  const { data: images } = await db.from("product_images").select("storage_path").eq("product_id", id);
  const { error } = await db.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
  const paths = (images ?? []).map((i) => i.storage_path).filter(Boolean) as string[];
  if (paths.length) await db.storage.from("product-images").remove(paths);
  redirect("/admin/products");
}

export async function saveCategory(_: State, form: FormData): Promise<State> {
  const { db } = await requireAdmin();
  const name = str(form, "name", 80);
  const { error } = await db.from("categories").insert({ name, slug: slugify(name), section: str(form, "section", 10), sort_order: num(form, "sort_order") ?? 0 });
  return done(error, "Category added.");
}

export async function updateOrder(_: State, form: FormData): Promise<State> {
  const { db } = await requireAdmin();
  const { error } = await db.rpc("admin_update_order", {
    p_order: str(form, "id", 40), p_status: str(form, "status", 20), p_payment_status: str(form, "payment_status", 20),
    p_courier: str(form, "courier", 100) || null, p_tracking_note: str(form, "tracking_note") || null, p_admin_note: str(form, "admin_note", 1000) || null,
  });
  return done(error, "Order updated.");
}

export async function updateCustomer(_: State, form: FormData): Promise<State> {
  const { db } = await requireAdmin();
  const { error } = await db.from("profiles").update({ full_name: str(form, "full_name", 120), phone: str(form, "phone", 30) }).eq("id", str(form, "id", 40));
  return done(error);
}

export async function createDiscount(_: State, form: FormData): Promise<State> {
  const { db } = await requireAdmin();
  const expires = str(form, "expires_at", 10);
  const { error } = await db.from("discount_codes").insert({
    code: str(form, "code", 40).toUpperCase(), kind: str(form, "kind", 10), value: num(form, "value"),
    min_order: num(form, "min_order") ?? 0, max_uses: num(form, "max_uses"), expires_at: expires ? `${expires}T23:59:59+01:00` : null,
  });
  return done(error, "Code created.");
}

const TABLES = ["discount_codes", "banners", "categories", "customer_reviews", "contact_messages"] as const;
const FLAGS = { discount_codes: "is_active", banners: "is_active", customer_reviews: "is_approved", contact_messages: "is_read" } as const;

export async function toggleRow(form: FormData) {
  const { db } = await requireAdmin();
  const table = str(form, "table", 30) as keyof typeof FLAGS;
  if (!(table in FLAGS)) return;
  await db.from(table).update({ [FLAGS[table]]: str(form, "value") === "true" }).eq("id", str(form, "id", 40));
  revalidatePath("/admin", "layout");
}

export async function deleteRow(form: FormData) {
  const { db } = await requireAdmin();
  const table = str(form, "table", 30) as (typeof TABLES)[number];
  if (!TABLES.includes(table)) return;
  const id = str(form, "id", 40);
  if (table === "banners") {
    const { data } = await db.from("banners").select("storage_path").eq("id", id).single();
    if (data?.storage_path) await db.storage.from("product-images").remove([data.storage_path]);
  }
  const { error } = await db.from(table).delete().eq("id", id);
  if (error) throw new Error(table === "categories" ? "Move or delete this category's products first." : error.message);
  revalidatePath("/admin", "layout");
}

export async function saveSettings(_: State, form: FormData): Promise<State> {
  const { db } = await requireAdmin();
  const text = ["business_name", "owner_name", "tagline", "description", "address", "phone", "email", "instagram", "whatsapp_number", "hours", "announcement", "map_query", "delivery_note"];
  const row: Record<string, unknown> = Object.fromEntries(text.map((k) => [k, str(form, k, 1000) || null]));
  row.instagram = str(form, "instagram", 60).replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, "") || null;
  row.whatsapp_number = str(form, "whatsapp_number", 20).replace(/\D/g, "") || null;
  row.delivery_fee = num(form, "delivery_fee") ?? 0;
  row.cod_enabled = form.has("cod_enabled");
  row.paystack_enabled = form.has("paystack_enabled");
  const { error } = await db.from("site_settings").update(row).eq("id", 1);
  revalidatePath("/", "layout");
  return done(error);
}
