import { RowActions } from "@/components/admin";
import { fmtDate } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/server";

export default async function Page() {
  const { db } = await requireAdmin();
  const { data } = await db.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <h1 className="h1">Messages</h1>
      {data?.map((m) => (
        <div key={m.id} className={`card ${m.is_read ? "opacity-60" : ""}`}><p className="font-medium">{m.name} · {m.contact} · {fmtDate(m.created_at)}</p><p className="my-2 whitespace-pre-line">{m.message}</p>
          <RowActions table="contact_messages" id={m.id} on={m.is_read} onLabel="Mark unread" offLabel="Mark read" /></div>
      ))}
      {!data?.length && <p>No messages yet.</p>}
    </>
  );
}
