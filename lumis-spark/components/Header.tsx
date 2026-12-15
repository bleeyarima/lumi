"use client";
import Link from "next/link";
import { useState } from "react";
import { Menu, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { Logo } from "./Logo";

const links = [["/", "Home"], ["/fashion", "Fashion"], ["/kitchen", "Kitchen & Household"], ["/about", "About"], ["/contact", "Contact"], ["/track", "Track order"]];

export function Header({ announcement }: { announcement: string | null }) {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  return (
    <header className="sticky top-0 z-30 border-b border-gold-200 bg-cream/95 backdrop-blur">
      {announcement && <p className="bg-ink px-4 py-2 text-center text-xs text-cream">{announcement}</p>}
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <button className="p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
        <Link href="/"><Logo /></Link>
        <nav className="hidden gap-6 text-sm lg:flex">{links.map(([h, t]) => <Link key={h} href={h} className="hover:text-gold-700">{t}</Link>)}</nav>
        <div className="flex items-center">
          <Link href="/account" className="p-2" aria-label="My account"><User /></Link>
          <Link href="/cart" className="relative p-2" aria-label={`Cart, ${count} items`}>
            <ShoppingBag />
            {count > 0 && <span className="absolute right-0 top-0 min-w-5 rounded-full bg-sage-700 px-1 text-center text-xs text-white">{count}</span>}
          </Link>
        </div>
      </div>
      {open && <nav className="wrap flex flex-col pb-3 lg:hidden">{links.map(([h, t]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="border-t border-gold-100 py-3">{t}</Link>)}</nav>}
    </header>
  );
}
