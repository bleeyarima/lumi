"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/client";
import { uploadImage } from "./ImageUpload";

export function BannerForm() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    setStatus("Saving…");
    try {
      const file = f.get("image") as File;
      const img = file?.size ? await uploadImage(file, "banners") : null;
      const { error } = await browserClient().from("banners").insert({
        placement: f.get("placement"), title: f.get("title") || null, subtitle: f.get("subtitle") || null,
        link: f.get("link") || null, sort_order: Number(f.get("sort_order")) || 0, image_url: img?.url ?? null, storage_path: img?.path ?? null,
      });
      if (error) throw new Error(error.message.includes("link") ? "Links must start with / or https://" : error.message);
      form.reset(); setStatus("Banner added."); router.refresh();
    } catch (err) { setStatus((err as Error).message); }
  }
  return (
    <form onSubmit={submit} className="card grid gap-3 sm:grid-cols-2">
      <select name="placement" className="input" aria-label="Placement"><option value="hero">Homepage hero</option><option value="promo">Promotional banner</option><option value="instagram">Instagram gallery photo</option></select>
      <input name="title" placeholder="Title" className="input" /><input name="subtitle" placeholder="Subtitle" className="input" />
      <input name="link" placeholder="Link, e.g. /fashion or https://…" className="input" /><input name="sort_order" type="number" placeholder="Order" className="input" />
      <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="self-center text-sm" aria-label="Image" />
      <button className="btn">Add banner</button><p role="status" className="self-center text-sm">{status}</p>
    </form>
  );
}
