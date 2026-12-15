import Link from "next/link";
import { login } from "@/app/actions/account";
import { ActionForm, Field } from "@/components/ActionForm";

export const metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="wrap max-w-md py-12"><h1 className="h1 mb-6">Sign in</h1>
      <ActionForm action={login} submit="Sign in">
        <input type="hidden" name="next" value={next ?? "/account"} />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
      </ActionForm>
      <p className="mt-4 text-sm"><Link className="underline" href="/register">Create an account</Link> · <Link className="underline" href="/forgot-password">Forgot password?</Link></p>
    </div>
  );
}
