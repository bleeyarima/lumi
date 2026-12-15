import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Settings } from "@/lib/types";
import { whatsappLink } from "@/lib/format";
import { subscribe } from "@/app/actions/shop";
import { ActionForm } from "./ActionForm";
import { Instagram } from "./Icons";
import { Logo } from "./Logo";

export function Footer({ s }: { s: Settings }) {
  return (
    <footer className="mt-20 border-t border-gold-200 bg-white">
      <div className="wrap grid gap-10 py-12 md:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-stone-600">{s.tagline}. Fashion, kitchen and household products.</p>
          <nav className="mt-4 flex flex-wrap gap-4 text-sm">
            <Link href="/fashion">Fashion</Link><Link href="/kitchen">Kitchen</Link><Link href="/about">About</Link><Link href="/contact">Contact</Link>
          </nav>
        </div>
        <ul className="space-y-3 text-sm">
          {s.address && <li className="flex gap-2"><MapPin className="h-5 w-5 shrink-0" />{s.address}</li>}
          {s.phone && <li className="flex gap-2"><Phone className="h-5 w-5" /><a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></li>}
          {s.email && <li className="flex gap-2 break-all"><Mail className="h-5 w-5 shrink-0" /><a href={`mailto:${s.email}`}>{s.email}</a></li>}
          {s.instagram && <li className="flex gap-2"><Instagram /><a href={`https://instagram.com/${s.instagram}`} target="_blank" rel="noreferrer">@{s.instagram}</a></li>}
          {s.hours && <li className="flex gap-2"><Clock className="h-5 w-5" />Open {s.hours}</li>}
        </ul>
        <div>
          <h2 className="font-display text-lg">Join our newsletter</h2>
          <ActionForm action={subscribe} submit="Subscribe" className="mt-3 space-y-3">
            <input className="input" type="email" name="email" required placeholder="Email address" aria-label="Email address" />
          </ActionForm>
        </div>
      </div>
      <p className="border-t border-gold-100 py-4 text-center text-xs text-stone-500">© {new Date().getFullYear()} {s.business_name}</p>
      {s.whatsapp_number && (
        <a href={whatsappLink(s.whatsapp_number, `Hello ${s.business_name}, I have a question.`)} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
          className="fixed bottom-4 right-4 z-40 rounded-full bg-sage-700 p-4 text-white shadow-lg transition hover:scale-105">
          <MessageCircle />
        </a>
      )}
    </footer>
  );
}
