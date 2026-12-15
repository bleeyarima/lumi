import "server-only";
import { serviceClient } from "./supabase/server";

async function call(path: string, init?: RequestInit) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("Online payment is not configured.");
  const res = await fetch(`https://api.paystack.co${path}`, {
    ...init, cache: "no-store",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  });
  const body = await res.json();
  if (!res.ok || !body.status) throw new Error(body.message || "Paystack request failed");
  return body.data;
}

export async function initialize(o: { email: string; amount: number; reference: string; callbackUrl: string }) {
  const data = await call("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({ email: o.email, amount: Math.round(o.amount * 100), currency: "NGN", reference: o.reference, callback_url: o.callbackUrl }),
  });
  return data.authorization_url as string;
}

/** Asks Paystack directly whether the money arrived, then records it. Never trust the browser or webhook body alone. */
export async function verifyAndRecord(reference: string) {
  const data = await call(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (data.status !== "success" || data.currency !== "NGN") return null;
  const { data: orderId, error } = await serviceClient().rpc("record_payment", {
    p_reference: reference, p_amount: data.amount / 100,
    p_raw: { id: data.id, channel: data.channel, paid_at: data.paid_at },
  });
  if (error) throw new Error(error.message);
  return orderId as string;
}
