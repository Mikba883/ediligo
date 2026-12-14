# Studio: come scrivere un annuncio che funziona (passo 3 dell'app)

L'AI scrive l'annuncio con le regole qui sotto (il prompt è in `lib/ai-annuncio.ts`). Se cambia una regola, va cambiata in tutti e due i posti.

## Chi legge e dove

- Si legge quasi sempre **dal telefono**, nella lista dei risultati dei portali (Immobiliare.it, Idealista, Casa.it, Subito).
- Nella lista si vedono **foto, prezzo, metri quadri, locali e le prime righe**. Le prime due frasi decidono se la persona apre l'annuncio o va avanti.
- Chi cerca ha già messo i filtri (zona, prezzo, metri, locali). Il testo non serve a "vendere un sogno": serve a **confermare in fretta** che la casa è quella giusta e a togliere i dubbi che fanno perdere tempo.

## Le regole

1. **Titolo concreto, niente aggettivi vuoti.** Tipo di casa, locali, metri e il punto di forza più forte. Esempio: *"Trilocale 85 m² con terrazzo, a 5 minuti dalla M2"*. Mai "splendido", "unico", "occasione", e niente MAIUSCOLE.
2. **Apertura (2 frasi) con i 3 motivi migliori.** Luce ed esposizione, esterni (balcone, terrazzo, giardino), trasporti, piano alto con ascensore, box. Sono le righe che si vedono senza aprire l'annuncio.
3. **La casa stanza per stanza, in ordine di visita.** Ingresso, zona giorno, cucina, camere, bagni, esterni, cantina e box. Frasi brevi, una informazione per frase.
4. **Numeri, non promesse.** Metri, piano, anno dei lavori, spese condominiali al mese, classe energetica. Un numero convince più di un aggettivo.
5. **La zona in concreto.** Fermate, scuole, negozi e parchi vicini solo se il venditore li ha scritti: l'AI non inventa nomi di vie, fermate o distanze.
6. **Onestà.** Niente cose non dette dal venditore. I difetti noti si dicono con calma ("da rinfrescare", "senza ascensore, al 3° piano"): chi viene a vedere la casa sa già cosa trova, e le visite inutili spariscono.
7. **Classe energetica sempre presente.** Per legge (D.Lgs. 192/2005, art. 6) gli annunci di vendita riportano la classe energetica. Se non la conosciamo, l'annuncio mostra `Classe energetica: [da completare]`, così il venditore non se ne dimentica.
8. **Il vantaggio Ediligo, in una riga.** "Documenti già verificati da un tecnico: chiedi il codice e li vedi prima della visita." Toglie il dubbio più grande di chi compra da un privato.
9. **Chiusura con un'azione sola.** Numero da chiamare (la segretaria AI di Ediligo, non il cellulare del venditore) e il codice dell'immobile. "Vendita da privato, nessuna provvigione": per chi compra è un risparmio vero e va detto.
10. **Formato da copiare e incollare.** Testo semplice, paragrafi separati da una riga vuota, elenchi con il trattino "–". Niente emoji, asterischi o simboli che i portali mostrano male. Lunghezza giusta: 900–1.600 caratteri.

## Cosa chiediamo al venditore

Prezzo, metri, locali, bagni, piano, spese condominiali e i punti forti (balcone, terrazzo, box, ascensore, giardino, cantina, portineria, aria condizionata, ristrutturata, arredata, doppia esposizione, vista libera), più un campo libero di **note** ("cucina rifatta nel 2022", "a 3 minuti dalla M2 Lambrate"). Quello che manca lo prendiamo dai documenti già letti (superficie della visura, locali e bagni della planimetria, classe dell'APE).

Se l'annuncio non piace, il venditore aggiunge note ("più corto", "metti in risalto il terrazzo") e lo rigenera: le note entrano nel prompt.

## Numero dell'annuncio e codice

- **Numero**: il venditore non mette il suo cellulare. Mette il numero Ediligo della sua casa, dove risponde una segretaria AI che qualifica chi chiama (mutuo, tempi, budget) e fissa le visite. Per ora il numero lo assegna l'admin dalla scheda del cliente. Lo studio della segretaria vera (agente vocale + numero) è a parte.
- **Codice dell'immobile** (tipo targa, `ED-4K7P`): si crea la prima volta che si apre il passo Annuncio, è unico e va nell'annuncio. Chi compra lo inserisce nell'app (sezione Compra, fase 2) e vede i documenti verificati.

## Dove pubblicare

I quattro portali che contano a Milano: Immobiliare.it, Idealista, Casa.it e Subito. Tutti hanno un'area per i privati. Nell'app c'è una mini-guida per ciascuno (dove si inserisce titolo, testo, prezzo e foto).
