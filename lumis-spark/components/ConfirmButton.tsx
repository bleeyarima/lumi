"use client";
export function ConfirmButton({ message, children, className = "text-red-700 underline" }: { message: string; children: React.ReactNode; className?: string }) {
  return <button className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}
