# Studio: il semaforo dei documenti

Il semaforo è la prima cosa che il venditore guarda nell'area. Deve rispondere a una domanda sola:
**"posso vendere, e cosa devo fare adesso?"**. Prima era una riga con un pallino emoji e un elenco.

## Cosa fanno le app che lo fanno bene

- **Stato a colpo d'occhio** (Apple Salute, app delle banche): un solo segnale grande, colori pieni, niente da leggere.
- **Frase che parla** (Satispay, Revolut): "Hai speso il 20% in meno", non "Stato: OK". Il titolo dice la situazione con parole normali.
- **Progressi a segmenti** (storie di Instagram, onboarding di Duolingo): un segmento per passo. Si vede quanti ne mancano senza contare.
- **Una sola prossima mossa** (Todoist, Google Foto "Da fare"): non 10 avvisi, ma il primo da fare, con chi se ne occupa.
- **Dettaglio a richiesta**: l'elenco completo resta sotto, chiuso se è lungo.

## Il semaforo nuovo

1. **Un semaforo vero**, verticale, con la luce accesa che "respira" (si spegne l'animazione con "riduci movimento").
   Spento (tutte grigie) finché mancano documenti obbligatori e non c'è niente di rosso o giallo.
2. **Titolo che parla**, con i numeri dentro:
   - rosso: "Fermati un attimo: 1 cosa da far vedere a un professionista"
   - giallo: "Si può vendere, ma prima 2 cose da sistemare"
   - verde: "Via libera: i documenti tornano"
   - spento: "Partiamo: carica il primo documento" / "Ci siamo quasi: 2 documenti obbligatori da caricare"
3. **Barra a segmenti**, uno per documento: verde in regola, giallo da sistemare, rosso non leggibile, azzurro caricato,
   grigio da caricare, animato mentre l'AI legge. Sotto: "3/4 obbligatori · 4/6 caricati" e i contatori 🔴🟡🟢.
4. **Prossima mossa**: il primo rosso, altrimenti il primo giallo, altrimenti il primo documento obbligatorio che manca.
   Con "se ne occupa: Geometra" quando serve un professionista.
5. **Tutti i controlli**, rossi prima, aperti se sono pochi.

Per chi è Free il semaforo c'è lo stesso, spento: "Il semaforo si accende con i tuoi documenti", e la prossima mossa
è passare a Premium. Così si capisce cosa si ottiene.

Il verde arriva solo quando ci sono tutti gli obbligatori (rogito, visura, planimetria, APE): rosso e giallo invece si
accendono subito, appena un documento fa vedere un problema.

Le regole che incrociano i dati restano quelle di `lib/semaforo.ts`: l'AI legge, le regole decidono il colore.
