import { register } from "@/app/actions/account";
import { ActionForm, Field } from "@/components/ActionForm";

export const metadata = { title: "Create account", robots: { index: false } };

export default function Page() {
  return (
    <div className="wrap max-w-md py-12"><h1 className="h1 mb-6">Create your account</h1>
      <ActionForm action={register} submit="Register">
        <Field label="Full name" name="full_name" autoComplete="name" />
        <Field label="Phone number" name="phone" type="tel" autoComplete="tel" />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password (8+ characters)" name="password" type="password" minLength={8} autoComplete="new-password" />
      </ActionForm>
    </div>
  );
}
