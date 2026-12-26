# Piano: 300 € anticipati, 500 € da chi compra, rimborso

**Stato:** fase 1 costruita e spenta finché non si mettono le chiavi di Stripe ([come accenderla](attivare-pagamenti.md)). Fasi 2 e 3 da fare, dopo il parere legale.

Dicembre 2026. Come portare nell'app il modello già spiegato in home.

## Il giro dei soldi

1. **Chi vende paga 300 €** e si sblocca il pacchetto.
2. Accetta una proposta e **indica chi compra**.
3. **Chi compra paga 500 €** e si sblocca il preliminare da firmare.
4. Il preliminare firmato viene caricato, l'admin controlla e **i 300 € tornano a chi vende**.

Se non si arriva al preliminare, i 300 € restano a Ediligo.

Commissioni con Stripe e carte europee standard (1,5% + 0,25 €): 4,75 € sui 300 € e 7,75 € sui 500 €, in tutto 12,50 € a vendita.
Quella sui 300 € non torna indietro con il rimborso.

## Com'era prima della fase 1

- Il pacchetto si attiva subito senza pagare. `properties.paid_at` esiste, ma nessuna pagina lo compila.
- La pagina di prenotazione dice "Oggi non paghi niente": va cambiata insieme al pagamento, perché la home dice che i 300 € si anticipano all'inizio.
- Il preliminare si può preparare (`lib/proposta.ts`), ma la firma avviene fuori dall'app e l'app non sa quando succede.
- Chi compra può avere un account (`house_views`) o aver solo telefonato (`phone_requests`).

## Prima di tutto: l'avvocato

Chiedere un compenso a chi compra quando si firma il preliminare somiglia alla provvigione di un mediatore. Per la legge 39/1989
chi fa mediazione senza i requisiti non ha diritto al compenso. Domande da fare:

1. I 500 € sono il prezzo di un servizio (documenti controllati, preliminare) o una provvigione? Come vanno descritti?
2. Serve l'iscrizione come mediatore?
3. Quando e come va informato chi compra? Proposta: nell'annuncio, nella scheda della casa e nella proposta d'acquisto.
4. Diritto di recesso di 14 giorni, sia per i 300 € sia per i 500 €: cosa succede se il lavoro è già iniziato?
5. Condizioni per il rimborso e per la perdita dei 300 €.

Al commercialista: IVA e documenti fiscali per i 300 €, per i 500 € e per il rimborso.

## Come lo costruiamo

**Fase 1. I 300 € di chi vende**
- Pagamento sulla pagina di Stripe: i dati della carta non passano dal nostro sito.
- Il pacchetto si sblocca quando Stripe conferma l'incasso, non quando si torna sul sito.
- Nuova tabella `payments`: casa, chi paga, tipo (anticipo o quota), importo, stato, riferimento Stripe, rimborso.
- Admin: pagato, da incassare, rimborsato. Bonifico segnato a mano.

**Fase 2. I 500 € di chi compra**
- Chi vende sceglie chi compra tra gli interessati, o inserisce nome e cellulare.
- Chi compra riceve un link personale, che funziona anche senza account.
- Il preliminare finale si scarica solo dopo il pagamento. Prima si vede la bozza.
- I 500 € compaiono nella scheda della casa e nella proposta, così nessuno li scopre alla fine.

**Fase 3. Il rimborso**
- Chi vende carica il preliminare firmato, l'admin lo controlla e conferma.
- Rimborso sulla stessa carta con cui ha pagato. Se la carta non è più valida, bonifico segnato a mano.
- Un rimborso solo per casa, mai più dell'importo pagato. Messaggio a chi vende.

**Fase 4. Prove e apertura**
- Prova completa con le carte finte di Stripe: pagamento rifiutato, doppio tocco, conferma ricevuta due volte, rimborso fallito.
- Poi un giro vero con cifre piccole, e solo dopo si accende per tutti.

La fase 1 si può costruire in modalità di prova senza aspettare il parere legale. Le fasi 2 e 3 dipendono dalle risposte.

## Decisioni

| Domanda | Proposta | Perché |
|---|---|---|
| Quando tornano i 300 €? | Alla firma del preliminare, non al pagamento dei 500 € | Se chi compra paga e poi non firma, non li abbiamo già restituiti. È anche quello che dice la home |
| Chi compra paga e poi non firma? | Gli restituiamo i 500 € | Li paga per firmare. Va confermato con l'avvocato |
| Il rimborso parte da solo? | No, lo conferma l'admin | All'inizio i casi sono pochi e un errore costa 300 € |
| Se la vendita salta dopo il preliminare? | I 300 € restano a chi vende, i 500 € a Ediligo | Il servizio è stato dato |
| E se si accordano fuori dall'app? | Nessun blocco | Chi vende perde il rimborso: è già un buon motivo per restare |

## Cosa serve

- Account Stripe intestato alla società, con partita IVA e conto corrente. Le chiavi vanno nelle impostazioni di Vercel, mai in chat.
- Risposte dell'avvocato e del commercialista.

## Fonti

- [Rimborsi Stripe](https://docs.stripe.com/refunds): parziali o totali dopo l'incasso; le commissioni iniziali non tornano. Non abbiamo trovato una scadenza per le carte: da confermare con Stripe, perché una vendita può durare mesi.
- [Tariffe Stripe Italia](https://stripe.com/it/payments/pricing)
- [Mediazione e nullità della provvigione, art. 6 legge 39/1989](https://www.diritto.it/mediazione-immobiliare-e-nullita-della-provvigione/): commento, non un parere sul nostro caso.
