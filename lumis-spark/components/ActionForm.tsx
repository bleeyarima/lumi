"use client";
import { startTransition, useActionState, useEffect, type ReactNode } from "react";
import type { State } from "@/app/actions/shop";

/** A form bound to a server action that shows errors and keeps what the user typed. */
export function ActionForm({ action, children, submit, className = "space-y-4", buttonClass = "btn" }: {
  action: (s: State, f: FormData) => Promise<State>; children: ReactNode; submit: string; className?: string; buttonClass?: string;
}) {
  const [state, run, pending] = useActionState(action, {} as State);
  useEffect(() => { if (state.redirect) window.location.assign(state.redirect); }, [state]);
  return (
    <form className={className} onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => run(data)); }}>
      {children}
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.message && <p role="status" className="rounded-lg bg-sage-100 p-3 text-sm text-sage-800">{state.message}</p>}
      <button className={buttonClass} disabled={pending || !!state.redirect}>{pending || state.redirect ? "Please wait…" : submit}</button>
    </form>
  );
}

export function Field({ label, name, type = "text", required = true, defaultValue, ...rest }:
  { label: string; name: string; type?: string; required?: boolean; defaultValue?: string | number | null } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "defaultValue">) {
  return (
    <label className="block text-sm font-medium">{label}
      <input className="input mt-1" name={name} type={type} required={required} defaultValue={defaultValue ?? ""} {...rest} />
    </label>
  );
}
