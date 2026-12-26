# Accendere il pagamento dei 300 €

Senza chiavi Stripe non cambia niente: il piano si attiva subito e il saldo si gestisce a mano.

## 1. Database

Su Supabase, SQL Editor: incolla ed esegui `supabase/migrations/0015_pagamenti.sql`. Va fatto prima delle chiavi:
senza la tabella il pagamento non si apre, e nessuno viene addebitato.

## 2. Stripe, in modalità di prova

1. Crea l'account su stripe.com e resta in modalità di prova.
2. Copia la chiave segreta di prova: comincia con `sk_test_`.
3. Aggiungi un webhook con questo indirizzo: `https://ediligo.vercel.app/api/pagamenti/webhook`
4. Eventi da scegliere: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `charge.refunded`.
5. Copia il segreto del webhook: comincia con `whsec_`.

## 3. Vercel

Nelle variabili d'ambiente di **Production** (è quella di ediligo.vercel.app), poi un nuovo deploy:

| Variabile | Valore |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` |

Le chiavi vanno solo qui, mai in chat o nel codice. Se ne manca una, il pagamento resta bloccato e il piano non si attiva.

## 4. Prova

- Carta che funziona: `4242 4242 4242 4242`, una scadenza futura, un codice qualsiasi.
- Carta rifiutata: `4000 0000 0000 0002`.
- Dopo il pagamento l'area si sblocca. In admin, nella scheda del cliente, compare "carta di prova, nessun soldo vero".

La prova usa il database vero: una casa pagata con la carta finta risulta "Pagato". Usa case di prova e cancellale prima di aprire.
Finché le chiavi sono di prova, chiunque conosca la carta finta può sbloccare il pacchetto, come oggi che si attiva gratis.

## 5. Soldi veri

Solo dopo le risposte di avvocato e commercialista: chiavi `sk_live_…`, un webhook nuovo creato in modalità reale
con il dominio definitivo, e `PAGAMENTI_VERI=1`. Senza quest'ultima le chiavi vere restano bloccate.

## In admin

- **Segna bonifico ricevuto**, nella scheda del cliente o del lead: sblocca il pacchetto e chiude la pagina di pagamento con carta, se ce n'è una aperta.
- **Annulla il bonifico**: torna "da incassare", il pacchetto resta attivo.
- **Pagamenti da controllare**, in Clienti: compare se una casa è stata pagata due volte o cancellata dopo il pagamento.
- **Rimborsi:** per ora si fanno dal pannello di Stripe; in admin compare "rimborsato".
