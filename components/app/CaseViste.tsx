import Link from "next/link";
import { Icon } from "@/components/Icon";
import { day } from "@/lib/casa-data";
import type { HouseView, Listing } from "@/lib/compratori";
import { listingMap, listingPhoto, listingTitle } from "@/lib/listing";
import { euro } from "@/lib/site";
import { annuncioOf, comuneOf } from "@/lib/vendita";

// Le case che chi compra ha aperto con il codice, con lo stato della visita.
export function CaseViste({ list }: { list: { v: HouseView; p: Listing }[] }) {
  return (
    <ul className="buy-history">
      {list.map(({ v, p }) => {
        const a = annuncioOf(p);
        return (
          <li key={v.id}>
            <Link href={`/area/compra/casa/${p.id}`} className="buy-hcard">
              <span className="buy-hcard-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={listingPhoto(p) ?? listingMap(p, true)} alt="" />
              </span>
              <span className="buy-hcard-text">
                <strong>{listingTitle(p)}</strong>
                <small>
                  <Icon name="pin" size={13} /> {comuneOf(p) ?? "Milano"}
                  {a?.prezzo ? ` · ${euro(a.prezzo)}` : ""}
                  {a?.mq ? ` · ${a.mq} m²` : ""}
                </small>
                {v.visit_requested_at ? (
                  <span className="buy-tag is-asked">
                    <Icon name="calendar" size={12} /> Visita chiesta il {day(v.visit_requested_at)}
                  </span>
                ) : (
                  <span className="buy-tag">Vista il {day(v.viewed_at)}</span>
                )}
              </span>
              <Icon name="chevron" size={18} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
