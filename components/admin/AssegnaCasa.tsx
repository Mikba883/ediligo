"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Scheda cliente (admin): architetto del sopralluogo e numero dell'annuncio. Il cliente li vede subito nell'app.
export type AssegnaInitial = { nome: string; studio: string; telefono: string; email: string; telefono_annuncio: string };

export function AssegnaCasa({ propertyId, initial }: { propertyId: string; initial: AssegnaInitial }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "ok" | "error">("idle");
  const set = (k: keyof AssegnaInitial) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setV({ ...v, [k]: e.target.value });
    setState("idle");
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    const res = await fetch(`/api/admin/casa/${propertyId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    }).catch(() => null);
    setState(res?.ok ? "ok" : "error");
    if (res?.ok) router.refresh();
  }

  return (
    <form className="adm-assegna" onSubmit={save}>
      <fieldset>
        <legend>Architetto del sopralluogo</legend>
        <label>
          Nome e cognome
          <input value={v.nome} onChange={set("nome")} placeholder="Arch. Giulia Rossi" />
        </label>
        <label>
          Studio
          <input value={v.studio} onChange={set("studio")} placeholder="Studio Rossi Architetti" />
        </label>
        <label>
          Telefono
          <input value={v.telefono} onChange={set("telefono")} inputMode="tel" placeholder="+39 …" />
        </label>
        <label>
          Email
          <input value={v.email} onChange={set("email")} type="email" placeholder="nome@studio.it" />
        </label>
      </fieldset>
      <fieldset>
        <legend>Annuncio</legend>
        <label>
          Numero Ediligo da mettere nell&apos;annuncio
          <input value={v.telefono_annuncio} onChange={set("telefono_annuncio")} inputMode="tel" placeholder="+39 02 …" />
        </label>
      </fieldset>
      <div className="adm-assegna-foot">
        <button className="btn btn-blue btn-sm" disabled={state === "saving"}>
          {state === "saving" ? "Salvo…" : "Salva"}
        </button>
        {state === "ok" && <small>Salvato: il cliente lo vede nell&apos;app.</small>}
        {state === "error" && <small className="adm-err">Non salvato. Riprova.</small>}
      </div>
    </form>
  );
}
