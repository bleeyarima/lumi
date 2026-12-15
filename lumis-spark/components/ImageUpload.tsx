"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";

/** Uploads straight from the browser to Supabase Storage. Storage and table policies allow admins only. */
export async function uploadImage(file: File, folder: string) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Use a JPG, PNG or WebP image under 5 MB.");
  const db = browserClient();
  const path = `${folder}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
  const { error } = await db.storage.from("product-images").upload(path, file);
  if (error) throw new Error(error.message);
  return { path, url: db.storage.from("product-images").getPublicUrl(path).data.publicUrl };
}

export function ProductImages({ productId, images }: { productId: string; images: { id: string; url: string; position: number; storage_path: string | null }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true); setError("");
    try { await task(); router.refresh(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const add = (files: FileList) => run(async () => {
    let position = Math.max(0, ...images.map((i) => i.position));
    for (const file of Array.from(files)) {
      const { path, url } = await uploadImage(file, productId);
      const { error } = await browserClient().from("product_images").insert({ product_id: productId, url, storage_path: path, position: ++position });
      if (error) throw new Error(error.message);
    }
  });
  const remove = (i: (typeof images)[number]) => run(async () => {
    const db = browserClient();
    const { error } = await db.from("product_images").delete().eq("id", i.id);
    if (error) throw new Error(error.message);
    if (i.storage_path) await db.storage.from("product-images").remove([i.storage_path]);
  });
  const makeMain = (id: string) => run(async () => {
    const { error } = await browserClient().from("product_images").update({ position: Math.min(...images.map((i) => i.position)) - 1 }).eq("id", id);
    if (error) throw new Error(error.message);
  });

  return (
    <div className="card">
      <h2 className="font-display text-xl">Photos</h2>
      <div className="mt-3 flex flex-wrap gap-3">{images.map((i, n) => (
        <div key={i.id} className="w-28 text-xs">
          <div className="relative aspect-[4/5] overflow-hidden rounded-lg"><Image src={i.url} alt="" fill sizes="112px" className="object-cover" /></div>
          <div className="mt-1 flex justify-between">{n === 0 ? <span>Main</span> : <button type="button" disabled={busy} onClick={() => makeMain(i.id)} className="underline">Make main</button>}<button type="button" disabled={busy} onClick={() => remove(i)} className="text-red-700 underline">Remove</button></div>
        </div>
      ))}</div>
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} className="mt-4 text-sm" onChange={(e) => e.target.files && add(e.target.files)} />
      {busy && <p className="text-sm">Working…</p>}{error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
