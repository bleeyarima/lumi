import { NextResponse, type NextRequest } from "next/server";
import { verifyAndRecord } from "@/lib/paystack";
import { siteUrl } from "@/lib/format";
import { serviceClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference") ?? "";
  if (!/^[A-Za-z0-9-]{8,60}$/.test(reference)) return NextResponse.redirect(`${siteUrl()}/track`);
  const db = serviceClient();
  const { data: pay } = await db.from("payments").select("orders(id,tracking_token)").eq("reference", reference).maybeSingle();
  const o = (pay as any)?.orders;
  if (!o) return NextResponse.redirect(`${siteUrl()}/track`);
  let ok = false;
  try { ok = !!(await verifyAndRecord(reference)); } catch (e) { console.error("Payment verification failed", e); }
  return NextResponse.redirect(`${siteUrl()}/order/${o.id}?t=${o.tracking_token}${ok ? "" : "&payment=failed"}`);
}
