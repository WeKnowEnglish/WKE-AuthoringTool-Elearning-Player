"use client";

import { useEffect, useState } from "react";
import { PublicationContent } from "@/lib/publishing/PublicationContent";
import type { Edition } from "@/lib/publishing/model";

const field = "block w-full rounded-lg border border-neutral-400 p-2";

export default function PreviewForm() {
  const [preview, setPreview] = useState<Edition | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const image = preview?.image;
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);
  return <div className="grid gap-8 xl:grid-cols-2">
    <form className="space-y-3 rounded-xl border p-4" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const text = (key: string) => String(data.get(key) ?? "").trim();
      const file = data.get("image");
      let cover = null;
      if (file instanceof File && file.size) {
        if (file.size > 8388608 || !["image/jpeg","image/png","image/webp"].includes(file.type))
          return setError("Choose a JPEG, PNG or WebP up to 8 MB.");
        if (!text("alt")) return setError("Describe your cover image first.");
        cover = URL.createObjectURL(file);
      }
      setError("");
      setPreview({title:text("title"), description:text("description"), body:text("body"), alt:text("alt"), image:cover, kind:"article", pdf:null});
    }}>
      <label className="block">URL slug
            <input className={field} required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" name="slug" />
          </label>
          <input type="hidden" name="kind" value="article" />
          <label className="block">Title<input className={field} required name="title" maxLength={100} /></label>
          <label className="block">Summary (also used in the link preview)<textarea className={field} required name="description" maxLength={240} /></label>
          <label className="block">Text (plain text; blank line for a new paragraph)<textarea className={field} name="body" rows={8} maxLength={20000} /></label>
          <label className="block">Cover image (JPG, PNG, or WebP, up to 8 MB)<input className={field} type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label>
          <label className="block">Image description for screen readers<input className={field} name="alt" maxLength={240} /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={!ready} type="submit" className="rounded-lg bg-teal-800 px-4 py-3 text-white">Preview article</button>
    </form>
    <section aria-live="polite" className="min-w-0 rounded-xl border p-5">
      {preview ? <PublicationContent edition={preview} mediaBase="" /> : <p>Choose Preview article to see your draft here.</p>}
    </section>
  </div>;
}
