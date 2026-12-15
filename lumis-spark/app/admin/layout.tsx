import Link from "next/link";
import { requireAdmin } from "@/lib/supabase/server";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };
const nav = [["", "Overview"], ["/products", "Products"], ["/categories", "Categories"], ["/orders", "Orders"], ["/customers", "Customers"], ["/marketing", "Marketing"], ["/messages", "Messages"], ["/settings", "Settings"]];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="wrap py-6">
      <nav className="flex gap-2 overflow-x-auto pb-3 text-sm">{nav.map(([h, t]) => <Link key={t} href={`/admin${h}`} className="shrink-0 rounded-full border border-gold-300 bg-white px-4 py-2">{t}</Link>)}</nav>
      <div className="mt-4 space-y-6">{children}</div>
    </div>
  );
}
