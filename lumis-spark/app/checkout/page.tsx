import { getSettings } from "@/lib/data";
import { createClient, getUser } from "@/lib/supabase/server";
import { CheckoutForm } from "./CheckoutForm";

export const metadata = { title: "Checkout", robots: { index: false } };

export default async function Page() {
  const [s, user] = await Promise.all([getSettings(), getUser()]);
  const db = await createClient();
  const addresses = user ? (await db.from("addresses").select("*").eq("user_id", user.id)).data ?? [] : [];
  const methods = [
    ...(s.paystack_enabled && process.env.PAYSTACK_SECRET_KEY ? [["paystack", "Pay online with Paystack"]] : []),
    ...(s.cod_enabled ? [["cod", "Cash on delivery"]] : []),
  ];
  return <CheckoutForm email={user?.email ?? ""} addresses={addresses} methods={methods} note={s.delivery_note} />;
}
