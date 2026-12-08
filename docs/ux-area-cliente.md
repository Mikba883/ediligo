# Studio UX: l'area cliente "La mia casa"

Obiettivo: chi ha valutato casa deve poter tornare in qualsiasi giorno, capire subito **a che punto è** e **cosa fare adesso**, e passare da una fase all'altra senza perdersi.

## Cosa fanno le app di riferimento

| App | Cosa prendiamo |
| --- | --- |
| **Satispay** (app) | Home con un solo numero grande in evidenza (il saldo) e poche azioni sotto. Barra in basso con 4–5 voci fisse, sempre uguali. Colori pieni, card arrotondate, testi brevissimi. |
| **Satispay Business** (web) | Menu laterale fisso a sinistra: logo, voci con icona, account in fondo. La pagina a destra cambia, il menu no. |
| **Revolut / N26** | Su telefono la barra in basso; su computer la stessa navigazione diventa un menu laterale. Stesse voci, due forme. |
| **Purplebricks, Opendoor, Casavo** (vendita casa) | Dashboard del venditore divisa per fasi (valutazione, documenti, annuncio, visite, offerte, rogito) con lo stato di ogni fase e una card "prossimo passo". |
| **Checklist di onboarding** (Stripe, Notion) | Barra di avanzamento "3 di 7" e una sola azione principale: riduce l'ansia di "cosa devo fare adesso?". |

## Regole che ne derivano

1. **Un solo "prossimo passo"** in alto, grande, con un pulsante. Tutto il resto è secondario.
2. **Il numero che conta in evidenza**: il valore stimato della casa, come il saldo in Satispay.
3. **Il percorso sempre visibile**: le 7 fasi (le stesse della home) nel menu, ognuna con il suo stato: fatta ✓, adesso ●, da fare ○, bloccata 🔒 (serve un pacchetto).
4. **Due forme, stesse voci**: menu laterale su computer, barra in basso su telefono (pollice), con le fasi scorrevoli in alto nella pagina della fase.
5. **Ogni fase ha la stessa pagina**: cosa succede, chi lo fa, cosa fai tu, quanto dura, stato e azione. Il cliente impara la struttura una volta sola.
6. **Più case, una alla volta**: si sceglie la casa attiva dal menu; tutte le pagine parlano di quella.
7. **Mai vicoli ciechi**: una fase bloccata spiega perché e dice come sbloccarla (il pacchetto giusto, con il prezzo).

## Struttura

- `/casa` — **Panoramica**: valore, prossimo passo, avanzamento, le fasi in breve.
- `/casa/fase/<fase>` — una pagina per fase: valutazione, documenti, ape, annuncio, visite, proposta, rogito.
- `/casa/profilo` — numero, case salvate (cambia o elimina), esci, privacy.

## Prossimi passi possibili

- Caricare e conservare i documenti nella fase Documenti (archivio privato, da decidere con l'informativa privacy).
- Stato dei pacchetti acquistati: oggi le fasi dopo la valutazione risultano "bloccate" finché non c'è un pacchetto.
- Notifiche via SMS/WhatsApp quando una fase cambia stato.
