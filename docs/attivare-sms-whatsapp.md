# Attivare il codice di verifica via SMS (e poi WhatsApp)

Il sito manda già il codice con **Twilio Verify**. Oggi è in "modalità prova": nessun SMS parte e il codice è sempre `123456`.
Per passare agli SMS veri servono solo 3 chiavi su Vercel. Non serve un numero italiano: con Verify il numero comprato su Twilio non viene usato.

> Le chiavi vanno **solo su Vercel**. Mai in chat, email o nel codice.

---

## Parte 1 — SMS (circa 15 minuti)

### 1. Account Twilio
- [ ] Entra su https://console.twilio.com
- [ ] Controlla che l'account **non sia più "Trial"**: in alto deve mancare la scritta "Trial account". Se c'è, premi **Upgrade** e carica un credito (20 € bastano per iniziare).
  - Con l'account Trial gli SMS arrivano **solo ai numeri verificati** da te: per i clienti non funziona.
- [ ] In **Messaging → Settings → Geo permissions** (o "SMS Geographic Permissions") controlla che **Italy** sia spuntata.

### 2. Servizio di verifica
- [ ] Vai su **Verify → Services → Create new**
- [ ] Nome: **Ediligo** (è quello che appare nel messaggio: "Il tuo codice Ediligo è …")
- [ ] Canale: lascia attivo **SMS**
- [ ] Salva e copia il **Service SID** (inizia con `VA…`)

### 3. Le chiavi dell'account
- [ ] Dalla pagina principale della console copia:
  - **Account SID** (inizia con `AC…`)
  - **Auth Token** (premi "Show" per vederlo)

### 4. Inseriscile su Vercel
- [ ] Vercel → progetto **ediligo** → **Settings → Environment Variables**
- [ ] Aggiungi queste 3, con **Production** e **Preview** spuntati:

| Nome | Valore |
| --- | --- |
| `TWILIO_ACCOUNT_SID` | `AC…` |
| `TWILIO_AUTH_TOKEN` | il token |
| `TWILIO_VERIFY_SERVICE_SID` | `VA…` |

- [ ] Se esiste la variabile `OTP_DEMO`, **cancellala** (o lasciala vuota) in Production.
- [ ] **Deployments → ultimo deploy → ⋯ → Redeploy**: le variabili nuove valgono solo dopo un nuovo deploy.

### 5. Prova
- [ ] Apri il sito, fai una valutazione e metti **il tuo cellulare**.
- [ ] Nella pagina del codice **non** deve più comparire la scritta della modalità prova con `123456`.
- [ ] Deve arrivarti un SMS con un codice di 6 cifre entro un minuto.
- [ ] Inserisci il codice: devi vedere la valutazione.
- [ ] Prova anche un codice sbagliato: deve dire "Codice non valido o scaduto".

### Se qualcosa non va
| Cosa vedi | Cosa controllare |
| --- | --- |
| "La verifica via SMS non è ancora attiva" | Le 3 variabili non ci sono in Production, o non hai fatto Redeploy |
| "Non riusciamo a inviare l'SMS" | Account ancora Trial, Italia non abilitata nelle Geo permissions, oppure chiavi copiate male |
| L'SMS non arriva | In Twilio → **Monitor → Logs → Verify** vedi l'errore preciso |
| Compare ancora `123456` | `OTP_DEMO=1` è ancora impostata in Production |

### Costi
Twilio fa pagare ogni verifica riuscita più il costo dell'SMS verso l'Italia: pochi centesimi a codice. Controlla i prezzi aggiornati su https://www.twilio.com/verify/pricing.
Il sito limita già gli invii: massimo 3 codici ogni 10 minuti per numero e 10 per connessione.

---

## Parte 2 — WhatsApp (qualche giorno, per le approvazioni)

Su WhatsApp il numero si vede, quindi conviene **italiano**. Due strade:

**A. Numero comprato su Twilio**
- [ ] **Phone Numbers → Buy a number → Italy**
- [ ] Twilio chiede un **Regulatory Bundle**: documento d'identità, indirizzo in Italia ed eventualmente partita IVA. Approvazione in qualche giorno.

**B. Una tua SIM italiana** (anche nuova, da pochi euro)
- [ ] Il numero **non deve essere attivo su WhatsApp** in nessun telefono.

Poi, per tutte e due:
- [ ] **Messaging → Senders → WhatsApp senders → Create** e collega il numero.
- [ ] Collega o crea l'account **Meta Business** e completa i dati: nome "Ediligo", logo, sito.
- [ ] Aspetta l'approvazione di **nome visualizzato** e **profilo** da parte di Meta.
- [ ] Nel servizio Verify "Ediligo" attiva anche il canale **WhatsApp** e scegli quel numero come mittente.

Quando è tutto approvato, scrivilo a Claude: si aggiunge nel sito la scelta "Ricevi il codice su WhatsApp o via SMS", con passaggio automatico all'SMS se WhatsApp non funziona.

---

## Riepilogo veloce
1. Account Twilio a pagamento, Italia abilitata
2. Verify → Service "Ediligo" → copia `VA…`
3. Copia `AC…` e Auth Token
4. Le 3 variabili su Vercel (Production + Preview), togli `OTP_DEMO`, Redeploy
5. Prova col tuo cellulare
