import Link from "next/link";
import { Icon } from "@/components/Icon";

export const volte = (n: number) => `${n} ${n === 1 ? "volta" : "volte"}`;

// Il collegamento a "Chi vuole vederla", con il pallino delle persone da contattare. Sta nella casa e nel passo Proposta.
export function VisitLink({ propertyId, requests, nuovi, views }: { propertyId: string; requests: number; nuovi: number; views: number }) {
  return (
    <Link href={`/area/casa/${propertyId}/visitatori`} className="casa-visit">
      <span className="casa-visit-ico" aria-hidden="true">
        <Icon name="users" size={20} />
        {nuovi > 0 && <i>{nuovi}</i>}
      </span>
      <span>
        <strong>Chi vuole vederla</strong>
        <small>
          {requests
            ? `${requests} ${requests === 1 ? "richiesta" : "richieste"} di visita${nuovi ? ` · ${nuovi} da contattare` : ""}`
            : views
              ? `Vista ${volte(views)}, ancora nessuna richiesta`
              : "Qui arrivano le richieste di visita"}
        </small>
      </span>
      <Icon name="chevron" size={18} />
    </Link>
  );
}
