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

## Gratis, poi piani (v2)

Come lavorano le app moderne con un livello gratuito e piani a pagamento (Spotify, Duolingo, Notion, Canva, Headspace) e cosa ne prendiamo:

| Schema | Esempio | In Ediligo |
| --- | --- | --- |
| **Prima dai valore, poi chiedi l'account** | Glassdoor e Medium: vedi un pezzo, per il resto crei un account gratuito | La valutazione è pronta e si vede sfocata; per vederla e avere il report completo si crea un **account gratuito** con il cellulare (niente password) |
| **Dopo la registrazione si entra subito "a casa"** | Notion, Canva: dopo il login sei nel tuo spazio, non su una pagina di ringraziamento | Dopo il codice SMS si entra in **La mia casa** con un messaggio di benvenuto e la valutazione già salvata |
| **Il livello gratuito è utile davvero** | Spotify Free, Duolingo | Il piano **Gratis** comprende valutazione, report completo con l'AI e valutazioni salvate |
| **La funzione bloccata si vede, con il prezzo, nel punto in cui serve** | Canva (corona sugli elementi Pro), Duolingo | Ogni fase bloccata dice cosa contiene e mostra **"Passa al piano …"** con il prezzo, senza mandare altrove |
| **Il piano attuale sempre visibile, con un solo passo successivo** | Badge "Free" + "Passa a Premium" nel menu | Nel menu e nella panoramica: "Il tuo piano: Gratis · Passa al piano Essenziale" |
| **Confronto dei piani in una pagina, piano attuale evidenziato, uno consigliato** | Pagine "Piani" di Notion e Spotify | `/casa/piani`: Gratis, Essenziale (consigliato), Assistito; chi ha l'Essenziale passa all'Assistito pagando la differenza |
| **Il prezzo accanto al risparmio** | Purplebricks | Report e piani mostrano quanto costerebbe l'agenzia (3% + IVA) |

### I nomi dei piani

- **Gratis**: l'account. Valutazione, report completo, valutazioni salvate.
- **Essenziale** (290 €): tutto quello che serve per vendere da soli con l'AI (documenti, annuncio, foto, segretaria AI, proposta su modelli controllati).
- **Assistito** (990 €): l'Essenziale più le persone: certificatore APE, geometra, avvocato e una persona di Ediligo al tuo fianco.

Nomi descrittivi e non tecnici: dicono *quanto aiuto ricevi*, non che cosa compri. Si cambiano in `lib/site.ts`.

## Il report completo (v2)

Preso dai report di valutazione professionali e dai servizi di valutazione online: oltre a valore, confronti, mercato e strategia ora ci sono la **pagella** della casa (8 voci da 1 a 10 rispetto alla zona), **tre scenari** di prezzo e tempi (veloce, mercato, ambizioso), il **quartiere** (trasporti, servizi, chi compra, cosa sta cambiando), l'**andamento OMI** della zona negli ultimi 10 anni, **quanto ti resta in tasca** con un'agenzia e con Ediligo, **cosa conviene fare** prima di vendere (costi e aumento di valore, anche quello che non conviene), la **bozza dell'annuncio** e i **documenti da preparare** per quella casa. Un indice in alto porta a ogni sezione. I report salvati prima di questa versione si vedono come prima, senza le sezioni nuove.

## Panoramica v3: come Uber e Satispay

| App | Schema | In Ediligo |
| --- | --- | --- |
| **Satispay** | In alto il saldo, grande, su una card scura; sotto 4 azioni rotonde (invia, ricevi, negozi, ricarica) | Card scura con il **valore della casa**, la casa attiva, il piano e 4 azioni: Report, Documenti, Nuova casa, Piani |
| **Uber** | Durante una corsa, una sola card "viaggio in corso" con lo stato, la barra dei passaggi e un pulsante | Card **"Prossimo passo"** con la barra delle 7 fasi (fatte, adesso, bloccate) e un solo pulsante |
| **Uber** | Pagina "Servizi": tessere tutte uguali, una per servizio, sempre visibili | **"I tuoi servizi"**: una tessera per fase con chi lo fa e lo stato: Fatto, Adesso, Incluso, oppure 🔒 con il nome del piano che lo sblocca |
| **Uber One** | Abbonamento proposto con il risparmio in grande e un pulsante | Card del piano successivo: «Risparmi circa X € rispetto all'agenzia» e «Passa al piano …» |
| **Satispay** | Lista dei movimenti in ordine di tempo | **Attività**: account creato, valutazione salvata, report pronto, piano attivato |
| **Satispay / Uber** | Barra in basso con 4 voci fisse | Home, Percorso, Piani, Profilo |

Ordine della pagina: saldo → prossimo passo → servizi → piano → attività e case. Una sola azione principale (il pulsante blu della card "Prossimo passo"); tutto il resto è secondario.
