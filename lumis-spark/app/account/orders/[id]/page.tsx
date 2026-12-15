import { notFound } from "next/navigation";
import { ORDER_COLS, OrderDetails } from "@/components/OrderDetails";
import { createClient, requireUser } from "@/lib/supabase/server";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const db = await createClient();
  const { data } = await db.from("orders").select(`${ORDER_COLS}, order_items(*)`).eq("id", (await params).id).eq("user_id", user.id).maybeSingle();
  if (!data) notFound();
  return <div className="wrap max-w-2xl py-10"><h1 className="h1 mb-4">{(data as any).order_number}</h1><OrderDetails o={data} /></div>;
}
