import type { Metadata } from "next";
import { Footer, TopBar } from "@/components/Site";

export const metadata: Metadata = { title: "Informativa privacy — Ediligo", robots: { index: false } };

export default function PrivacyPage() {
  return (
    <>
      <TopBar />
      <main id="contenuto" className="section" style={{ paddingTop: "3rem" }}>
        <div className="wrap"><div className="prose">
          <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4rem)" }}>Informativa privacy</h1>
          <p className="notice" style={{ margin: "1.5rem 0" }}>
            Bozza da far verificare a un legale prima della pubblicazione. Mancano i dati del titolare.
          </p>

          <h2>Chi tratta i tuoi dati</h2>
          <p>Titolare del trattamento: [ragione sociale, sede, partita IVA, email di contatto].</p>

          <h2>Quali dati raccogliamo</h2>
          <p>
            Nome, email o telefono, la richiesta che ci fai e, se usi la quotazione, le caratteristiche della casa che
            inserisci (zona, metri quadri, stato, piano).
          </p>

          <h2>Perché e su quale base</h2>
          <ul>
            <li>Per rispondere alla tua richiesta e ricontattarti: base giuridica è la tua richiesta (art. 6.1.b GDPR).</li>
            <li>
              Per inviarti aggiornamenti e offerte, solo se hai spuntato la casella facoltativa: base giuridica è il tuo
              consenso (art. 6.1.a GDPR), revocabile in ogni momento.
            </li>
          </ul>

          <h2 id="segretaria">Quando chiami la segretaria virtuale</h2>
          <p>
            Al numero di Ediligo risponde un assistente automatico, non una persona: te lo dice all&apos;inizio della
            chiamata. Serve a capire quale casa ti interessa e a passare la tua richiesta a chi vende.
          </p>
          <ul>
            <li>
              <strong>Cosa raccogliamo:</strong> il numero da cui chiami, il nome, il numero da richiamare, la casa che ti
              interessa e, se vuoi dirli, budget, mutuo, tempi, quando puoi venire, domande e cifra proposta. Servono solo
              nome e numero: al resto puoi non rispondere.
            </li>
            <li>
              <strong>Trascrizione:</strong> la conversazione viene trascritta. L&apos;audio non viene conservato. La
              trascrizione si cancella dopo 30 giorni.
            </li>
            <li>
              <strong>Chi riceve la richiesta:</strong> il proprietario della casa per cui chiami, che vede quello che hai
              detto di volergli far sapere e ti richiama. Può usare i tuoi contatti solo per quella vendita. Riceve anche
              un SMS di avviso, senza i tuoi dati. Se non troviamo la casa e ci lasci il tuo numero, la richiesta arriva a
              Ediligo, che ti richiama.
            </li>
            <li>
              <strong>Perché possiamo farlo:</strong> per rispondere alla tua richiesta (art. 6.1.b GDPR).
            </li>
            <li>
              <strong>Nessuna decisione automatica:</strong> l&apos;assistente raccoglie le informazioni. Se richiamarti,
              farti vedere la casa o accettare una proposta lo decide sempre il proprietario.
            </li>
            <li>
              <strong>Se non vuoi parlare con un assistente automatico</strong> o non vuoi la trascrizione, chiudi la
              chiamata e scrivici a [email], oppure chiedi la visita dal sito.
            </li>
          </ul>
          <p>
            Non dire all&apos;assistente dati che non servono, come salute, documenti o coordinate bancarie: non te li
            chiederà mai.
          </p>

          <h2>Quando vendi casa</h2>
          <p>
            Il tuo nome, il tuo numero e il numero civico non vengono dati a chi chiama la segretaria virtuale: può dire solo
            la via e quello che c&apos;è nell&apos;annuncio. Usiamo il
            tuo cellulare anche per avvisarti con un SMS quando arriva una richiesta per la tua casa.
          </p>

          <h2>Proposta e preliminare</h2>
          <p>
            Quando chi vende manda una proposta o un preliminare, chi compra vede i dati scritti nel testo: quelli della casa e
            quelli delle persone che firmano. Chi vende riceve la copia firmata che chi compra carica nell&apos;app. I documenti
            personali caricati in Account li vede solo chi li ha caricati.
          </p>

          <h2>Se sei un professionista</h2>
          <p>
            Se ci lasci i tuoi contatti per collaborare, raccogliamo nome, studio, telefono, email, professione, comuni in cui
            lavori e quello che scrivi nelle note. Li usiamo solo per valutare la collaborazione e ricontattarti: base giuridica
            è la tua richiesta (art. 6.1.b GDPR).
          </p>

          <h2>Per quanto tempo</h2>
          <p>
            I dati della richiesta per 12 mesi dall&apos;ultimo contatto, salvo che tu diventi cliente. I dati per gli
            aggiornamenti fino alla revoca del consenso. Le trascrizioni delle telefonate per 30 giorni.
          </p>

          <h2>Con chi li condividiamo</h2>
          <p>
            Con i fornitori tecnici che ci servono per gestire il sito e i contatti, nominati responsabili del
            trattamento. Con i professionisti del network solo se ci chiedi un loro servizio. Non vendiamo i tuoi dati.
          </p>
          <p>
            Per la segretaria virtuale e gli SMS usiamo Twilio (telefonate e SMS), ElevenLabs (voce e trascrizione, con un
            modello di intelligenza artificiale di Anthropic), Supabase (archivio dei dati), Vercel (sito) e Stripe (pagamenti con carta: i dati della carta li tratta Stripe, a
            noi arriva solo l&apos;esito). Alcuni di
            questi fornitori possono trattare i dati fuori dall&apos;Unione Europea: in quel caso usiamo le garanzie
            previste dal GDPR [da verificare per ogni fornitore: decisione di adeguatezza o clausole contrattuali
            standard].
          </p>

          <h2>I tuoi diritti</h2>
          <p>
            Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opporti al trattamento scrivendo a
            [email]. Puoi anche presentare reclamo al Garante per la protezione dei dati personali.
          </p>
        </div></div>
      </main>
      <Footer />
    </>
  );
}
