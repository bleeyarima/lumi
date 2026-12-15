import { resetPassword } from "@/app/actions/account";
import { ActionForm, Field } from "@/components/ActionForm";

export const metadata = { title: "New password", robots: { index: false } };

export default function Page() {
  return (
    <div className="wrap max-w-md py-12"><h1 className="h1 mb-6">Choose a new password</h1>
      <ActionForm action={resetPassword} submit="Save password"><Field label="New password" name="password" type="password" minLength={8} autoComplete="new-password" /></ActionForm>
    </div>
  );
}
