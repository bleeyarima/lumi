import { createHmac, timingSafeEqual } from "node:crypto";
import { verifyAndRecord } from "@/lib/paystack";

export async function POST(request: Request) {
  const raw = await request.text();
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) return new Response("Not configured", { status: 503 });
  const expected = Buffer.from(createHmac("sha512", key).update(raw).digest("hex"));
  const given = Buffer.from(request.headers.get("x-paystack-signature") ?? "");
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return new Response("Invalid signature", { status: 401 });
  try {
    const event = JSON.parse(raw);
    if (event.event === "charge.success") await verifyAndRecord(String(event.data.reference));
  } catch (e) {
    console.error("Webhook failed", e);
    return new Response("Error", { status: 500 }); // Paystack will retry
  }
  return new Response("OK");
}
