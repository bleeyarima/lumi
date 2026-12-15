"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, requireUser } from "@/lib/supabase/server";
import { safePath, siteUrl } from "@/lib/format";
import type { State } from "./shop";

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);

export async function login(_: State, form: FormData): Promise<State> {
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword({ email: str(form, "email"), password: String(form.get("password") ?? "") });
  if (error) return { error: "Wrong email or password, or your email is not yet confirmed." };
  redirect(safePath(form.get("next")));
}

export async function register(_: State, form: FormData): Promise<State> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  const db = await createClient();
  const { data, error } = await db.auth.signUp({
    email: str(form, "email"), password,
    options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=/account`, data: { full_name: str(form, "full_name", 120), phone: str(form, "phone", 30) } },
  });
  if (error) return { error: error.message };
  if (data.session) redirect("/account");
  return { message: "Check your email and click the link to confirm your account." };
}

export async function forgotPassword(_: State, form: FormData): Promise<State> {
  const db = await createClient();
  await db.auth.resetPasswordForEmail(str(form, "email"), { redirectTo: `${siteUrl()}/auth/callback?next=/reset-password` });
  return { message: "If that email has an account, a reset link is on its way." };
}

export async function resetPassword(_: State, form: FormData): Promise<State> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  const db = await createClient();
  const { error } = await db.auth.updateUser({ password });
  if (error) return { error: "Open the reset link from your email again, then set a new password." };
  redirect("/account");
}

export async function logout() {
  const db = await createClient();
  await db.auth.signOut();
  redirect("/");
}

export async function updateProfile(_: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const db = await createClient();
  const { error } = await db.from("profiles").update({ full_name: str(form, "full_name", 120), phone: str(form, "phone", 30) }).eq("id", user.id);
  revalidatePath("/account");
  return error ? { error: "Could not save." } : { message: "Profile saved." };
}

export async function addAddress(_: State, form: FormData): Promise<State> {
  const user = await requireUser();
  const db = await createClient();
  const row = Object.fromEntries(["label", "full_name", "phone", "address", "city", "state"].map((k) => [k, str(form, k)]));
  if (Object.values(row).some((v) => !v)) return { error: "Complete every address field." };
  const { error } = await db.from("addresses").insert({ ...row, user_id: user.id });
  revalidatePath("/account");
  return error ? { error: "Could not save." } : { message: "Address saved." };
}

export async function deleteAddress(form: FormData) {
  await requireUser();
  const db = await createClient();
  await db.from("addresses").delete().eq("id", str(form, "id", 40));
  revalidatePath("/account");
}
