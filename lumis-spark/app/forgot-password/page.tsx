import { forgotPassword } from "@/app/actions/account";
import { ActionForm, Field } from "@/components/ActionForm";

export const metadata = { title: "Forgot password", robots: { index: false } };

export default function Page() {
  return (
    <div className="wrap max-w-md py-12"><h1 className="h1 mb-6">Reset your password</h1>
      <ActionForm action={forgotPassword} submit="Send reset link"><Field label="Email" name="email" type="email" /></ActionForm>
    </div>
  );
}
