"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { SELLER_STATUS, type SellerStatus } from "@/lib/compratori-opzioni";

// Il venditore segna a che punto è con un visitatore, gli dà un voto e scrive le sue note. Le vede solo lui.
export function VisitorFeedback({
  propertyId,
  viewId,
  status,
  rating,
  feedback,
}: {
  propertyId: string;
  viewId: string;
  status: SellerStatus;
  rating: number | null;
  feedback: string | null;
}) {
  const router = useRouter();
  const [st, setSt] = useState<SellerStatus>(status);
  const [stars, setStars] = useState<number | null>(rating);
  const [note, setNote] = useState(feedback ?? "");
  const [state, setState] = useState<"idle" | "busy" | "saved" | "error">("idle");
  const dirty = st !== status || stars !== rating || note.trim() !== (feedback ?? "");

  async function save(patch: Record<string, unknown>) {
    setState("busy");
    const res = await fetch(`/api/casa/${propertyId}/visitatori/${viewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => null);
    setState(res?.ok ? "saved" : "error");
    if (res?.ok) router.refresh();
  }

  return (
    <div className="vf">
      <div className="vf-status" role="group" aria-label="Etichetta">
        <span>Etichetta</span>
        <div className="vf-tags">
          {SELLER_STATUS.map((x) => (
            <button
              key={x.id}
              type="button"
              className={`vf-tag st-${x.id}${st === x.id ? " is-on" : ""}`}
              aria-pressed={st === x.id}
              onClick={() => {
                if (st === x.id) return;
                setSt(x.id);
                save({ status: x.id });
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
      </div>

      <div className="vf-rate" role="group" aria-label="Il tuo voto">
        <span>Il tuo voto</span>
        <span className="vf-stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={stars && n <= stars ? "is-on" : ""}
              aria-label={`${n} su 5`}
              aria-pressed={stars === n}
              onClick={() => {
                const v = stars === n ? null : n;
                setStars(v);
                save({ rating: v });
              }}
            >
              <Icon name="star" size={18} />
            </button>
          ))}
        </span>
      </div>

      <label className="vf-note">
        <span>Note private (le vedi solo tu)</span>
        <textarea
          className="input"
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Com'è andata? Es. Molto interessato, deve sentire la banca."
        />
      </label>
      <div className="vf-foot">
        {state === "saved" && !dirty && (
          <span className="vf-ok">
            <Icon name="check" size={14} stroke={3} /> Salvato
          </span>
        )}
        {state === "error" && <span className="vf-err">Non salvato, riprova.</span>}
        {note.trim() !== (feedback ?? "") && (
          <button type="button" className="btn btn-soft vf-save" disabled={state === "busy"} onClick={() => save({ feedback: note })}>
            {state === "busy" ? "Salvo…" : "Salva le note"}
          </button>
        )}
      </div>
    </div>
  );
}
