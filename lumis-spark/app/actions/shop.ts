"use server";
import { redirect } from "next/navigation";
import { createClient, getUser, serviceClient } from "@/lib/supabase/server";
import { initialize } from "@/lib/paystack";
import { siteUrl } from "@/lib/format";
import type { Quote } from "@/lib/types";

export type State = { error?: string; message?: string; redirect?: string };
type Item = { variant_id: string; quantity: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const cleanItems = (items: unknown): Item[] =>
  (Array.isArray(items) ? items : []).slice(0, 60)
    .filter((i) => UUID.test(i?.variant_id) && Number.isInteger(i?.quantity) && i.quantity > 0 && i.quantity <= 50)
    .map((i) => ({ variant_id: i.variant_id, quantity: i.quantity }));

export async function getQuote(items: Item[], code?: string): Promise<Quote> {
  const { data, error } = await serviceClient().rpc("quote_cart", { p_items: cleanItems(items), p_code: code?.slice(0, 40) || null });
  if (error) throw new Error("Could not price your cart.");
  return data as Quote;
}

export async function placeOrder(_: State, form: FormData): Promise<State> {
  let items: Item[] = [];
  try { items = cleanItems(JSON.parse(str(form, "items", 20000))); } catch { /* handled below */ }
  if (!items.length) return { error: "Your cart is empty." };

  const email = str(form, "email", 200);
  const phone = str(form, "phone", 30);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!/^\+?[0-9 ()-]{10,20}$/.test(phone)) return { error: "Enter a valid phone number." };

  const user = await getUser();
  const method = str(form, "payment_method", 10);
  const { data, error } = await serviceClient().rpc("place_order", { p: {
    items, email, phone, user_id: user?.id ?? "",
    customer_name: str(form, "customer_name", 120), address: str(form, "address"), state: str(form, "state", 60),
    city: str(form, "city", 80), instructions: str(form, "instructions"),
    payment_method: method, discount_code: str(form, "discount_code", 40) || null,
  } });
  // P0001 = messages written for customers inside place_order
  if (error) return { error: error.code === "P0001" ? error.message : "We could not place your order. Please try again." };

  const orderUrl = `/order/${data.id}?t=${data.token}`;
  if (method === "paystack") {
    try {
      return { redirect: await initialize({ email, amount: data.total, reference: data.reference, callbackUrl: `${siteUrl()}/payment/callback` }) };
    } catch {
      return { redirect: `${orderUrl}&payment=failed` };
    }
  }
  return { redirect: orderUrl };
}

export async function retryPayment(form: FormData) {
  const id = str(form, "id", 40), token = str(form, "token", 40);
  if (!UUID.test(id) || !UUID.test(token)) redirect("/track");
  const db = serviceClient();
  const { data: o } = await db.from("orders").select("*").eq("id", id).eq("tracking_token", token).maybeSingle();
  const back = `/order/${id}?t=${token}`;
  if (!o || o.payment_method !== "paystack" || o.payment_status !== "unpaid" || o.status !== "pending") redirect(back);
  const reference = `${o.order_number}-${crypto.randomUUID().slice(0, 8)}`;
  await db.from("payments").insert({ order_id: o.id, provider: "paystack", reference, amount: o.total });
  let url = `${back}&payment=failed`;
  try { url = await initialize({ email: o.email, amount: Number(o.total), reference, callbackUrl: `${siteUrl()}/payment/callback` }); }
  catch { /* show the failure message on the order page */ }
  redirect(url);
}

export async function trackOrder(_: State, form: FormData): Promise<State> {
  const { data } = await serviceClient().from("orders").select("id,tracking_token")
    .eq("order_number", str(form, "order_number", 30).toUpperCase()).eq("phone", str(form, "phone", 30)).maybeSingle();
  if (!data) return { error: "No order matches that order number and phone number." };
  return { redirect: `/order/${data.id}?t=${data.tracking_token}` };
}

export async function subscribe(_: State, form: FormData): Promise<State> {
  const db = await createClient();
  const { error } = await db.from("newsletter_subscribers").insert({ email: str(form, "email", 200).toLowerCase() });
  if (error && error.code !== "23505") return { error: "Enter a valid email address." };
  return { message: "Thank you. You are on the list." };
}

export async function sendMessage(_: State, form: FormData): Promise<State> {
  if (str(form, "website")) return { message: "Message sent." }; // honeypot for bots
  const db = await createClient();
  const { error } = await db.from("contact_messages").insert({ name: str(form, "name", 120), contact: str(form, "contact", 200), message: str(form, "message", 2000) });
  return error ? { error: "Please fill in every field (message of at least 5 characters)." } : { message: "Message sent. We will get back to you." };
}

export async function addReview(_: State, form: FormData): Promise<State> {
  const user = await getUser();
  if (!user) return { error: "Please sign in to leave a review." };
  const db = await createClient();
  const { error } = await db.from("customer_reviews").insert({
    user_id: user.id, product_id: str(form, "product_id", 40), author_name: str(form, "author_name", 60),
    rating: Number(form.get("rating")), comment: str(form, "comment", 800),
  });
  if (error) return { error: error.code === "23505" ? "You have already reviewed this product." : "Please complete your review." };
  return { message: "Thank you. Your review will appear after approval." };
}
