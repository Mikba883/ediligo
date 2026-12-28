# Ediligo

Servizi per chi vende casa da privato a Milano: quotazione con dati OMI, controllo documenti, annuncio e foto con l'AI, professionisti a prezzo fisso.

## Cosa c'è

| Percorso | Contenuto |
|---|---|
| `/` | Home B (attuale): "Vendi casa da privato. Senza stress.", una sola azione: la consulenza gratuita. Le quattro cose che fa l'AI, il semaforo, professionisti, calcolatore, prezzi, domande |
| `/inizia` | Dove portano i bottoni "Inizia". Prima domanda: vendere o comprare? Chi vende va a `/consulenza`, chi compra al modulo su budget, mutuo e tempi; alla fine si apre l'area giusta |
| `/consulenza` | Questionario della consulenza (indirizzo + 8 domande, poi nome e cellulare). Niente codice SMS: crea account e casa e porta all'area riservata |
| `/area` | Area riservata semplificata: 1 consulenza (con un primo semaforo dalle risposte), 2 documenti letti e incrociati, 3 richieste e moduli (in arrivo), 4 professionisti |
| `/v1` | Home A (la precedente, per i test A/B): "Vendi casa da privato. Senza stress.", campo indirizzo come CTA principale, telefono con l'app, griglia dei servizi, calcolatore della provvigione (venditore e acquirente), tre passi, prezzi, domande, barra CTA fissa su telefono |
| `/valuta` | "Scopri quanto vale casa tua": indirizzo (o link dell'annuncio) → analisi dell'indirizzo → domande, una per schermata → nome e cellulare → codice SMS → valutazione. Si può aprire già con l'indirizzo: `/valuta?indirizzo=Via...` |
| `/app` | "Scarica l'app": bottone per installarla, passaggi per iPhone, Android e computer (codice QR), schermate vere, domande |
| `/brand` | Studio grafico v2 (logo, colori, tinte dei servizi, caratteri) |
| `/privacy` | Bozza di informativa, da validare con un legale |
| `docs/studio-confronto.md` | Come è fatta la tabella di confronto della home (agenzia, fai da te, Ediligo) e perché |
| `docs/studio-cliente.md` | Studio v2 dal punto di vista del cliente: paure, messaggio, direzione visiva, percorso |
| `docs/direzione-b.md` | Regole grafiche in uso: la casa al centro, due verdi, righe al posto dei riquadri |
| `docs/studio-grafico.md` | Studio v1 (superato) con il benchmark dei concorrenti diretti e indiretti (`docs/benchmark/`) |
| `docs/anteprima/` | Screenshot delle pagine |

## Avvio

```bash
npm install
npm run dev
```

Poi apri http://localhost:3000.

## Sito in arrivo

Finché il sito non apre, sul dominio pubblico (ediligo.it) si vede solo la pagina `/in-arrivo` (al posto della home; gli altri indirizzi portano lì). La regola è in `proxy.ts`.

- **Aprire il sito:** su Vercel, `SITO_APERTO=1` nelle variabili d'ambiente di Production, poi un nuovo deploy.
- **Vederlo prima:** apri `ediligo.vercel.app`, sempre aperto a chi ha il link e fuori da Google (i dati sono quelli veri). Su ediligo.it entra da `/admin/accesso` (il sito resta aperto su quel browser), oppure usa le anteprime di Vercel e `npm run dev`, dove è sempre aperto.

## App sul telefono (PWA)

Il sito si installa come un'app: icona sulla schermata Home, a tutto schermo, si apre su `/area`. Niente store.

- `app/manifest.ts` (nome, icone, pagina iniziale), `public/icone/` (si rigenerano con `npm run build-icone`, serve Playwright), `public/sw.js` e `public/offline.html` (solo la pagina "Non c'è internet": nessun dato personale resta sul telefono).
- Inviti: sezione in home (`components/AppPromo.tsx`), foglio dopo il login sul telefono, al massimo una volta al mese, e riga nell'Account (`components/InstallApp.tsx`). Android apre la finestra del browser, iPhone mostra i passaggi, il computer un codice QR.
- L'app resta legata all'indirizzo da cui si installa: usare sempre il dominio definitivo.
- Su iPhone l'app può chiedere di nuovo il login: gli SMS (Twilio) devono essere attivi.

## Mappa di Milano

La mappa 3D della home (`public/mappa/milano.svg` e `data/mappa-milano.json`) si genera con `npm run build-mappa` da: confini ISTAT dei comuni della Città metropolitana (openpolis/geojson-italy, CC BY 4.0), autostrade e tangenziali di Natural Earth (pubblico dominio) e zone OMI di Milano. I file di partenza sono in `data/geo-raw/`.

## Dati di zona

**Altre città.** `data/zone-italia.json` contiene le quotazioni OMI 2026/1 dei comuni capoluogo di provincia (115 città oltre Milano, abitazioni civili o, se mancano, di tipo economico), più una zona "Tutta la città" con la mediana delle zone urbane. Si genera con `node scripts/build-omi-italia.mjs data/omi-raw/OMI_capoluoghi_2026-1.csv`. Fuori Milano non ci sono ancora i confini delle zone né lo storico: chi valuta sceglie la zona dall'elenco (o "Tutta la città") e l'andamento dei prezzi non viene mostrato. Per i comuni non capoluogo servirebbe l'export OMI nazionale completo.

`data/zone-milano.json` contiene le **quotazioni OMI dell'Agenzia delle Entrate per il Comune di Milano, semestre 2026/1** (42 zone, abitazioni civili, stato normale e ottimo) con lo storico dal 2004 per calcolare l'andamento dei prezzi. Si genera dall'export in `data/omi-raw/`:

```bash
npm run build-omi -- data/omi-raw/OMI_Milano_2004-2026.csv
```

Come funziona la stima:
- lo **stato della casa** sceglie la fascia OMI: buono = normale, nuova = ottimo, ristrutturata = a metà, da ristrutturare = metà bassa della normale;
- piano, ascensore, extra e classe energetica aggiungono correttivi dichiarati (`lib/valuation.ts`), da tarare sulle compravendite reali;
- l'**indirizzo** viene assegnato alla zona OMI che lo contiene, usando i confini ufficiali (`data/zone-milano-confini.json`, perimetri OMI 2025/2 ripubblicati dal Comune di Milano, CC BY 4.0; originali in `data/omi-raw/`). Se l'indirizzo cade in una zona senza quotazioni residenziali (R2, agricola) si usa la zona più vicina (`data/omi-zone-coords.json`).

`data/omi-raw/OMI_capoluoghi_2026-1.csv` contiene il semestre 2026/1 di tutti i capoluoghi italiani, utile per allargare il servizio ad altre città.

## Configurazione

Copia `.env.example` in `.env.local`:

- `NEXT_PUBLIC_WHATSAPP_NUMBER`: mostra il pulsante WhatsApp nel modulo.
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAGAMENTI_VERI`: anticipo di chi vende con carta (`lib/stripe.ts`, `lib/payments.ts`, migrazione 0015). Vuote, il piano si attiva subito e il saldo si gestisce a mano. Guida: `docs/attivare-pagamenti.md`.
- `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`: salvano i contatti nella tabella creata da `supabase/migrations/0001_leads.sql`. Senza queste variabili il modulo risponde che non è ancora collegato e non salva nulla.

Prezzi dei pacchetti: `lib/site.ts`.

## Indirizzi e verifica del cellulare

- **Indirizzi:** `/api/geocode` cerca l'indirizzo nel Comune di Milano con OpenStreetMap (Nominatim) e assegna la zona più vicina. Nominatim va bene per il prototipo (max 1 richiesta al secondo, niente autocompletamento); per la produzione serve Google Places o Mapbox, e con i dati OMI reali i confini ufficiali delle zone.
- **Foto della casa:** la carica il proprietario dalla scheda dell'immobile. Finché non c'è si vede una mappa stilizzata (`lib/mappa-casa.ts`), disegnata una volta con i dati di OpenStreetMap (Nominatim per l'indirizzo, Overpass per strade e palazzi) e salvata in `properties.house.mappa`. Chi compra vede solo la zona, senza segnaposto e con il centro spostato. Se i server non rispondono compare un disegno generico e si riprova dopo un'ora. Con tanti immobili serve un servizio a pagamento.
- **Codice SMS:** `/api/otp/send` e `/api/otp/verify` usano Twilio Verify (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`). Senza Twilio, con `OTP_DEMO=1` (o in sviluppo) la verifica è in modalità prova: nessun SMS, codice `123456`, e la pagina lo dice. In produzione senza Twilio e senza `OTP_DEMO` la verifica è disattivata.
- Dopo la verifica il contatto viene salvato su Supabase con `phone_verified = true` (migrazione `0002_phone_verified.sql`).

## Tre modi di partire

La valutazione (`/valuta`, e la CTA in home) parte in tre modi:

1. **Link dell'annuncio** (`?da=link&url=…`): `/api/estrai` apre la pagina con lo strumento web fetch di Anthropic e ne legge metri, piano, stato, spazi esterni, classe energetica, prezzo e foto.
2. **Documenti** (`?da=documenti`): visura, planimetria, APE o rogito, in PDF o foto (massimo 4 file, 3 MB). Si leggono i dati dell'immobile e quanti sono i proprietari; nomi e codici fiscali no. I file non vengono salvati.
3. **Domande**, una per schermata.

Con link e documenti il venditore vede una scheda con i dati trovati, li corregge e completa quelli mancanti (lo stato della casa va sempre confermato). Le letture prima della verifica del cellulare sono al massimo 8 al giorno per connessione (tabella `extractions`, migrazione `0005_extractions.sql`, con un'impronta dell'IP e non l'IP). Codice: `lib/ai-extract.ts`, `lib/extract-schema.ts`.

La stima usa la **superficie commerciale** (`lib/valuation.ts`): se il venditore dà i metri calpestabili si aggiungono muri (10%), balconi e terrazzi (30% fino a 25 m², 10% oltre), giardino (10%, poi 2%) e cantina (25%). Il box compreso nel prezzo si valuta a parte.

## Report con l'AI

Dopo la valutazione, chi ha verificato il cellulare può caricare fino a 12 foto e ricevere un report scritto con l'AI (`/report`):

1. `/api/report/comparables` cerca annunci simili in zona e i dati di mercato del quartiere con la ricerca web di Anthropic, sui portali immobiliari e sugli osservatori pubblici;
2. `/api/report/generate` guarda le foto (anche quelle dell'annuncio) e scrive il report: valore con margine d'errore, confronti con correzioni in percentuale e prezzo al m² corretto, mercato del quartiere (tempo medio di vendita, sconto in trattativa, offerta, domanda) con le fonti, strategia (prezzo minimo, passi nel tempo, obiezioni dei compratori), affitto indicativo, cosa fare prima di pubblicare. I dati OMI fanno da controllo.

- Serve `ANTHROPIC_API_KEY` (console.anthropic.com). Modello e istruzioni: `lib/ai-report.ts`; formato del report: `lib/report-schema.ts`.
- Le foto vengono ridimensionate nel browser e non vengono salvate. I report finiscono nella tabella `reports` (migrazione `0004_reports.sql`).
- Massimo 3 report al giorno per cellulare. Il permesso dura 24 ore ed è firmato con `REPORT_SECRET` (o, se manca, con `SUPABASE_SERVICE_ROLE_KEY`).
- È una stima, non una perizia: prima del lancio va provata su vendite reali di cui si conosce il prezzo.

## Pacchetti nell'area cliente

Nelle fasi comprese in un pacchetto, `/casa/fase/...` mostra "Sblocca con Annuncio · 300 €" (o "Passa al Completo · 700 €" per chi ha già l'Annuncio). Dopo la conferma il pacchetto si attiva subito sulla casa, a prezzo intero (`/api/casa/[id]/pacchetto`), e le fasi comprese si sbloccano. Il pagamento online (Stripe) non c'è ancora: il pacchetto resta "da saldare" (`paid_at` vuoto) e il cliente viene contattato per il pagamento. Colonne nella migrazione `0007_packages.sql`, da applicare su Supabase.

## Documenti: cosa fa l'AI

L'AI di Ediligo legge i documenti, li incrocia, prepara le richieste e organizza. Non firma e non certifica nulla: quello resta ai professionisti.

1. **Legge ed estrae i dati** (`lib/ai-documents.ts`, tipi in `lib/documents.ts`). Per ogni documento estrae dati fissi (`DocFacts`):
   - rogito o successione: tipo di atto, data, proprietari e quote, se il venditore è tra loro, titoli edilizi citati, accettazione dell'eredità;
   - visura: categoria, classe, vani, superficie, rendita, intestatari;
   - planimetria: locali, bagni, disposizione, se torna con i dati del venditore;
   - ispezione ipotecaria: ipoteche attive, pignoramenti, altre formalità;
   - APE: classe, codice, rilascio, scadenza;
   - pratiche del Comune: elenco in ordine di data e confronto del progetto approvato con la planimetria (l'AI riceve anche la planimetria, se è già caricata).
   Nomi e codici fiscali non vengono estratti.
2. **Incrocia e dà il semaforo** (`lib/semaforo.ts`, regole fisse, non un giudizio dell'AI):
   - 🟢 tutto torna: venditore tra gli intestatari, nessuna ipoteca, APE valido, progetto e planimetria uguali;
   - 🟡 da gestire: ipoteca (mutuo da chiudere), eredità o donazione, casa comprata da meno di 5 anni, APE scaduto o in scadenza entro 6 mesi, intestatari diversi tra Catasto e atto;
   - 🔴 serve un professionista: intestatario diverso dal venditore, planimetria diversa dalla casa, lavori senza pratica, pignoramento.
3. **Prepara richieste e documenti**: da fare (delega e accesso agli atti, rettifica catastale, proposta e preliminare, imposte e registrazione, schede per geometra e certificatore).

I documenti letti prima di questa versione non hanno `fatti`: vanno ricaricati per entrare nel semaforo. I vecchi tipi "conformità" e "condominio" non compaiono più nel pannello.

## Home B: consulenza gratuita senza SMS

- `/api/consulenza` salva il contatto (`leads`, `need = "Consulenza gratuita"`, risposte in `survey`, migrazione `0010_consulenza.sql`; senza la migrazione si salva senza risposte) e, se il numero è nuovo, crea account e casa (`mode = "consulenza"`, risposte in `house.survey`) e apre la sessione.
- Se il numero ha già un account la sessione **non** si apre: chiunque potrebbe scrivere il numero di un altro. Il contatto si salva lo stesso e per entrare serve il codice SMS.
- Chi ha solo case della consulenza e apre `/casa` viene mandato a `/area`.
- Domande e primo semaforo dalle risposte: `lib/consulenza.ts`.

## App dopo il login (fase 1: venditore)

`/area` è un'app in stile telefono con due viste, ognuna con il suo menu in basso: chi vende (**La tua casa**, **Chi l'ha vista**, **Valuta**, **Account**) e chi compra (**Cerca**, **Case viste**, **Cosa cerchi**, **Account**). "Accedi" chiede prima se vuoi vendere o comprare; la vista resta nel cookie `ediligo_vista` e si cambia da Account.

- Dopo il quiz (`/consulenza`) si apre `/area/offerta`: prenota la visita dell'architetto a 300 €. Il bottone attiva subito Premium (il pagamento lo gestiamo a mano, Stripe dopo).
- Vendi: le schede degli immobili; "Aggiungi un altro immobile" rifà il quiz (chi è già dentro aggiunge la casa al suo account).
- `/area/casa/[id]`: i 5 passi, `/area/casa/[id]/[passo]` (sopralluogo, documenti, annuncio, proposta, notaio).
- Architetto, numero dell'annuncio, codice dell'immobile e annuncio stanno in `properties.house` (jsonb): **nessuna migrazione nuova**. L'admin assegna architetto e numero dalla scheda cliente (`/admin/clienti/[id]`).
- L'annuncio lo scrive l'AI (`lib/ai-annuncio.ts`) con le regole di `docs/studio-annuncio.md`.

## Chi compra (fase 2)

Serve la migrazione `supabase/migrations/0012_compratori.sql` (tabelle `buyer_profiles` e `house_views`). Senza, le pagine si aprono ma il profilo e le richieste di visita non si salvano.

- `/compra-casa` ("Trova casa" nel menu del sito): i vantaggi per chi compra, il codice dell'annuncio e la registrazione (nome, cellulare, email, budget, mutuo, tempi, zona). Come la consulenza: un numero nuovo entra subito nell'app; un numero già registrato deve entrare con il codice SMS. Chi scrive un codice da fuori passa a `/compra-casa/registrati?codice=ED-XXXX`, solo il modulo: alla fine (o dopo il login) si apre quella casa.
- Primo documento (casa, identità, documenti personali): se la sessione è nata senza SMS si conferma il cellulare con un codice (`components/app/ConfermaNumero.tsx`, `numeroDaConfermare` in `lib/session.ts`). Con gli SMS spenti non si chiede.
- Vista di chi compra: `/area/compra` (cerca un codice `ED-XXXX`), `/area/compra/viste` (case viste e visite chieste), `/area/compra/profilo` (cosa cerchi e documenti). Si trovano solo le case Premium con il codice.
- `/area/compra/casa/[id]`: foto, annuncio, numeri, stato dei documenti (mai i file) e "Chiedi di vederla". Il proprietario riceve i contatti solo con il consenso di chi compra.
- Segretaria virtuale (ElevenLabs): `/api/segretaria/cerca` trova la casa dal codice, dalla via (anche detta male) o dalla descrizione (comune, zona, prezzo, locali), `/api/segretaria/richiesta` salva la richiesta di chi chiama (`phone_requests`, migrazione `0013_segretaria.sql`), `/api/segretaria/contatto` salva tra i lead chi non ha trovato la casa. Serve `SEGRETARIA_SECRET` (almeno 24 caratteri), la stessa chiave salvata su ElevenLabs e mandata in `x-segretaria-key`. Senza chiave le tre API rispondono 401. Codice: `lib/segretaria.ts`.
- Pulizia automatica (`0014_pulizia_richieste.sql`): ogni notte il database cancella le richieste con l'ultimo contatto più vecchio di 12 mesi (moduli, telefonate, visite). Restano i clienti con un pacchetto e chi ha dato il consenso agli aggiornamenti. Anteprima senza cancellare: `select * from public.richieste_scadute();`.
- Avviso SMS al proprietario (`lib/avvisi.ts`): parte per ogni richiesta nuova, dall'app o dalla segretaria, al massimo uno ogni 10 minuti per casa. Si accende con `TWILIO_SMS_FROM` (numero, Messaging Service o nome mittente). L'SMS non contiene dati di chi compra.
- Venditore: `/area/casa/[id]/visitatori` ("Chi è interessato alla tua casa"): profilo di chi ha chiesto la visita, chiama / WhatsApp / email, stato, voto e note (le vede solo il venditore).
- Account: "Cosa cerchi" (profilo di chi compra) e "I tuoi documenti" (identità, codice fiscale, delibera del mutuo) nello Storage privato, percorso `{account}/identita/{tipo}` (`lib/identita.ts`). Li vede solo il titolare; il venditore vede solo "Documento d'identità caricato".
- Sul computer il menu a sinistra si chiude (restano le icone); la scelta resta salvata nel browser.
