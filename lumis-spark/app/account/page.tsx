import Link from "next/link";
import { addAddress, deleteAddress, logout, updateProfile } from "@/app/actions/account";
import { ActionForm, Field } from "@/components/ActionForm";
import { fmtDate, naira, STATES } from "@/lib/format";
import { createClient, requireUser } from "@/lib/supabase/server";

export const metadata = { title: "My account", robots: { index: false } };

export default async function Account() {
  const user = await requireUser();
  const db = await createClient();
  const [profile, orders, addresses, admin] = await Promise.all([
    db.from("profiles").select("full_name,phone").eq("id", user.id).single(),
    db.from("orders").select("id,order_number,status,total,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    db.from("addresses").select("*").eq("user_id", user.id),
    db.rpc("is_admin"),
  ]);
  return (
    <div className="wrap py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="h1">My account</h1>
        <div className="flex gap-3">{admin.data && <Link href="/admin" className="btn-gold">Admin dashboard</Link>}<form action={logout}><button className="btn-outline">Sign out</button></form></div>
      </div>
      <h2 className="h2 mt-8">My orders</h2>
      {orders.data?.length ? <ul className="mt-3 space-y-2">{orders.data.map((o) => (
        <li key={o.id}><Link href={`/account/orders/${o.id}`} className="card flex flex-wrap justify-between gap-2"><span className="font-medium">{o.order_number}</span><span>{fmtDate(o.created_at)}</span><span className="capitalize">{o.status}</span><span>{naira(o.total)}</span></Link></li>
      ))}</ul> : <p className="mt-3 text-stone-500">No orders yet.</p>}
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div><h2 className="h2 mb-3">Profile</h2>
          <ActionForm action={updateProfile} submit="Save profile" className="card space-y-4">
            <p className="text-sm text-stone-500">{user.email}</p>
            <Field label="Full name" name="full_name" defaultValue={profile.data?.full_name} />
            <Field label="Phone" name="phone" type="tel" defaultValue={profile.data?.phone} />
          </ActionForm>
        </div>
        <div><h2 className="h2 mb-3">Saved addresses</h2>
          {addresses.data?.map((a) => (
            <div key={a.id} className="card mb-2 flex justify-between gap-3 text-sm"><p><b>{a.label}</b>: {a.full_name}, {a.address}, {a.city}, {a.state}</p>
              <form action={deleteAddress}><input type="hidden" name="id" value={a.id} /><button className="underline">Remove</button></form></div>
          ))}
          <ActionForm action={addAddress} submit="Add address" className="card space-y-3">
            <Field label="Label" name="label" defaultValue="Home" /><Field label="Full name" name="full_name" /><Field label="Phone" name="phone" type="tel" />
            <Field label="Address" name="address" /><Field label="City / town" name="city" />
            <label className="block text-sm font-medium">State<select name="state" required className="input mt-1">{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
          </ActionForm>
        </div>
      </div>
    </div>
  );
}
