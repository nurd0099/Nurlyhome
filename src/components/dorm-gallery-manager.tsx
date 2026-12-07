"use client";

import { useState, type ChangeEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { updateDormGallery } from "@/app/actions-dorm-gallery";

type Labels = { title: string; help: string; choose: string; saving: string; error: string; saved: string; limit: string };

export function DormGalleryManager({ dormId, initialImages, labels }: {
  dormId: string;
  initialImages: string[];
  labels: Labels;
}) {
  const [images, setImages] = useState(initialImages);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (!files.length) return;
    if (files.length > 8 || images.length + files.length > 8 || files.some((file) => file.size > 25 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      setMessage(labels.error);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setMessage(labels.error); return; }
    setBusy(true);
    setMessage("");
    const uploaded: string[] = [];
    try {
      const { data: { user: uploader }, error: authError } = await supabase.auth.getUser();
      if (authError || !uploader) throw new Error("authentication required");
      for (const file of files) {
        const path = `${uploader.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("dorm-photos").upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw error;
        uploaded.push(supabase.storage.from("dorm-photos").getPublicUrl(path).data.publicUrl);
      }
      const nextImages = [...images, ...uploaded];
      const result = await updateDormGallery(dormId, nextImages);
      if (!result.ok) throw new Error(result.error);
      setImages(nextImages);
      setMessage(labels.saved);
    } catch {
      if (uploaded.length) {
        const paths = uploaded.map((url) => {
          const marker = "/storage/v1/object/public/dorm-photos/";
          const index = url.indexOf(marker);
          return index >= 0 ? decodeURIComponent(url.slice(index + marker.length)) : "";
        }).filter(Boolean);
        await supabase.storage.from("dorm-photos").remove(paths);
      }
      setMessage(labels.error);
    } finally {
      setBusy(false);
    }
  }

  return <section className="gallery-manager">
    <h2>{labels.title}</h2>
    <p className="muted">{labels.help}</p>
    <label className="outline-button gallery-manager-picker">{labels.choose}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || images.length >= 8} onChange={upload} />
    </label>
    {busy && <p className="muted" role="status">{labels.saving}</p>}
    {message && <p className="muted" role="status">{message}</p>}
    {!!images.length && <div className="gallery-manager-grid">{images.map((image, index) => <div key={`${image}-${index}`} style={{ backgroundImage: `url('${image}')` }} />)}</div>}
    {images.length >= 8 ? <p className="muted">{labels.limit}</p> : null}
  </section>;
}
