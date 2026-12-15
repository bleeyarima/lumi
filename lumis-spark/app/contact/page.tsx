import { MessageCircle } from "lucide-react";
import { sendMessage } from "@/app/actions/shop";
import { ActionForm, Field } from "@/components/ActionForm";
import { getSettings } from "@/lib/data";
import { whatsappLink } from "@/lib/format";

export const metadata = { title: "Contact Us", alternates: { canonical: "/contact" } };

export default async function Contact() {
  const s = await getSettings();
  return (
    <div className="wrap py-12">
      <h1 className="h1">Contact us</h1>
      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <p>{s.address}</p>
          <p><a className="underline" href={`tel:${s.phone?.replace(/\s/g, "")}`}>{s.phone}</a></p>
          <p className="break-all"><a className="underline" href={`mailto:${s.email}`}>{s.email}</a></p>
          {s.instagram && <p><a className="underline" href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noreferrer">@{s.instagram}</a></p>}
          <p>Hours: {s.hours}</p>
          {s.whatsapp_number && <a className="btn" href={whatsappLink(s.whatsapp_number, "Hello Lumi's Spark!")} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" /> Chat on WhatsApp</a>}
          {s.map_query && <iframe title="Map" loading="lazy" className="mt-4 h-72 w-full rounded-2xl border-0" src={`https://www.google.com/maps?q=${encodeURIComponent(s.map_query)}&output=embed`} />}
        </div>
        <ActionForm action={sendMessage} submit="Send message" className="card space-y-4 self-start">
          <Field label="Name" name="name" />
          <Field label="Phone or email" name="contact" />
          <label className="block text-sm font-medium">Message<textarea name="message" required minLength={5} rows={5} className="input mt-1" /></label>
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        </ActionForm>
      </div>
    </div>
  );
}
