import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import { Icon } from "@/components/Icon";
import type { Visitor } from "@/lib/compratori";

// La scheda che porta a "Chi è interessato alla tua casa": quante persone hanno chiesto la visita, chi sono e quante aspettano risposta.
// Sta nella casa e nel passo Proposta. È l'unico blocco verde acceso della pagina: è la notizia più importante.
export function VisitLink({ propertyId, visitors, views }: { propertyId: string; visitors: Visitor[]; views: number }) {
  const n = visitors.length;
  const nuovi = visitors.filter((x) => x.v.seller_status === "nuovo").length;
  // Prima chi aspetta una risposta.
  const faces = [...visitors].sort((a, b) => Number(b.v.seller_status === "nuovo") - Number(a.v.seller_status === "nuovo")).slice(0, 3);
  return (
    <Link href={`/area/casa/${propertyId}/visitatori`} className={`visit-card${n > 0 ? "" : " is-empty"}`}>
      <span className="visit-card-text">
        <strong>{n === 0 ? "Chi è interessato alla tua casa" : n === 1 ? "1 persona vuole vederla" : `${n} persone vogliono vederla`}</strong>
        <small>
          {n === 0 && views === 0
            ? "Qui trovi chi chiede di vederla, con i contatti."
            : nuovi > 0
              ? `${nuovi} da contattare`
              : `Casa vista ${views} ${views === 1 ? "volta" : "volte"}`}
        </small>
      </span>
      {n > 0 && (
        <span className="visit-card-faces" aria-hidden="true">
          {faces.map((x) => (
            <Avatar key={x.v.id} name={x.account?.name ?? null} src={x.call ? null : `/api/casa/${propertyId}/visitatori/${x.v.id}/foto`} />
          ))}
          {n > faces.length && <i>+{n - faces.length}</i>}
        </span>
      )}
      <Icon name="chevron" size={20} />
    </Link>
  );
}
