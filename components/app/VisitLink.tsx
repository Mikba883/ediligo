import Link from "next/link";
import { Avatar } from "@/components/app/Avatar";
import { Icon } from "@/components/Icon";
import type { Visitor } from "@/lib/compratori";

// La scheda che porta a "Chi è interessato alla tua casa": quante persone hanno chiesto la visita, chi sono e quante aspettano risposta.
// Sta nella casa e nel passo Proposta. Verde scuro, per non confondersi con i colori dei 5 passi.
export function VisitLink({ propertyId, visitors, views }: { propertyId: string; visitors: Visitor[]; views: number }) {
  const n = visitors.length;
  const nuovi = visitors.filter((x) => x.v.seller_status === "nuovo").length;
  // Prima chi aspetta una risposta.
  const faces = [...visitors].sort((a, b) => Number(b.v.seller_status === "nuovo") - Number(a.v.seller_status === "nuovo")).slice(0, 4);
  return (
    <Link href={`/area/casa/${propertyId}/visitatori`} className="visit-card">
      <span className="visit-card-top">
        <span className="visit-card-title">Chi è interessato alla tua casa</span>
        {nuovi > 0 && <span className="visit-card-new">{nuovi} da contattare</span>}
      </span>
      {views > 0 || n > 0 ? (
        <span className="visit-card-mid">
          <span className="visit-card-n">
            <b>{n}</b>
            <span>
              <strong>{n === 1 ? "richiesta di visita" : "richieste di visita"}</strong>
              Casa vista {views} {views === 1 ? "volta" : "volte"}
            </span>
          </span>
          {n > 0 && (
            <span className="visit-card-faces" aria-hidden="true">
              {faces.map((x) => (
                <Avatar key={x.v.id} name={x.account?.name ?? null} src={x.call ? null : `/api/casa/${propertyId}/visitatori/${x.v.id}/foto`} />
              ))}
              {n > faces.length && <i>+{n - faces.length}</i>}
            </span>
          )}
        </span>
      ) : (
        <span className="visit-card-none">
          <Icon name="users" size={26} />
          <span>Quando qualcuno chiede di vedere la tua casa, lo trovi qui con i contatti.</span>
        </span>
      )}
      <span className="visit-card-cta">
        {n > 0 ? "Guarda chi sono" : "Apri la pagina"} <Icon name="arrow" size={18} />
      </span>
    </Link>
  );
}
