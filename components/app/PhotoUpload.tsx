"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { FOTO_EVENT } from "@/components/app/Avatar";

// Carica una foto: la rimpicciolisce nel browser (JPEG, lato lungo max) e la manda al sito.
async function shrink(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return await new Promise((ok) => canvas.toBlob((b) => ok(b ?? file), "image/jpeg", 0.85));
}

export function PhotoUpload({
  url,
  max = 1600,
  className,
  label,
  children,
}: {
  url: string;
  max?: number;
  className?: string;
  label: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Scegli una foto.");
    setBusy(true);
    setError("");
    const blob = await shrink(file, max);
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg" }, body: blob }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? "Foto non caricata. Riprova.");
    window.dispatchEvent(new Event(FOTO_EVENT));
    router.refresh();
  }

  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()} disabled={busy} aria-label={label}>
        {busy ? <span className="photo-busy">Carico…</span> : children}
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
      {error && (
        <span className="photo-error" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
