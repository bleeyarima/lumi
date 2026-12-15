import { saveSettings } from "@/app/actions/admin";
import { ActionForm, Field } from "@/components/ActionForm";
import { getSettings } from "@/lib/data";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page() {
  await requireAdmin();
  const s = await getSettings();
  const f = (label: string, name: keyof typeof s, required = false) => <Field label={label} name={name} required={required} defaultValue={s[name] as string} />;
  return (
    <>
      <h1 className="h1">Website settings</h1>
      <ActionForm action={saveSettings} submit="Save settings" className="card max-w-xl space-y-4">
        {f("Business name", "business_name", true)}{f("Owner / contact name", "owner_name")}{f("Tagline", "tagline")}
        <label className="block text-sm font-medium">Business description<textarea name="description" rows={4} defaultValue={s.description ?? ""} className="input mt-1" /></label>
        {f("Announcement bar (leave blank to hide)", "announcement")}{f("Address", "address")}{f("Phone", "phone")}{f("Email", "email")}
        {f("Instagram username", "instagram")}{f("WhatsApp number (234…)", "whatsapp_number")}{f("Business hours", "hours")}{f("Map search text", "map_query")}
        <Field label="Flat delivery fee (₦, 0 = confirm later)" name="delivery_fee" type="number" min="0" defaultValue={s.delivery_fee} />
        {f("Delivery note at checkout", "delivery_note")}
        <label className="flex gap-2"><input type="checkbox" name="cod_enabled" defaultChecked={s.cod_enabled} /> Accept cash on delivery</label>
        <label className="flex gap-2"><input type="checkbox" name="paystack_enabled" defaultChecked={s.paystack_enabled} /> Accept Paystack online payment</label>
        <p className="text-xs">Paystack secret key: {process.env.PAYSTACK_SECRET_KEY ? "configured on the server" : "not set. Add PAYSTACK_SECRET_KEY in Vercel."}</p>
      </ActionForm>
    </>
  );
}
