import { trackOrder } from "@/app/actions/shop";
import { ActionForm, Field } from "@/components/ActionForm";

export const metadata = { title: "Track your order" };

export default function Page() {
  return (
    <div className="wrap max-w-md py-12"><h1 className="h1 mb-6">Track your order</h1>
      <ActionForm action={trackOrder} submit="Find order">
        <Field label="Order number" name="order_number" placeholder="LS-261215-00001" />
        <Field label="Phone number used for the order" name="phone" type="tel" />
      </ActionForm>
    </div>
  );
}
