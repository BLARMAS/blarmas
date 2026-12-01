import type { Metadata } from "next";
import MiniCalendario from "../../components/calendario/MiniCalendario";
import Promemoria from "../../components/Promemoria";
import Statistica from "../../components/ui/Statistica";
import {
  caricaAttivita,
  caricaProgetti,
  caricaPromemoria,
  caricaSessione,
} from "../../lib/db";
import { oggiIso } from "../../lib/date";
import { comeEventi, eScaduta, inScadenza, primoNome } from "../../lib/tipi";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const sessione = (await caricaSessione())!; // il layout ha già controllato che ci sia
  const oggi = oggiIso();
  const [progetti, attivita, promemoria] = await Promise.all([
    caricaProgetti(sessione.organizzazioneId, oggi),
    caricaAttivita(sessione),
    caricaPromemoria(sessione),
  ]);

  const aperte = attivita.filter((a) => a.stato !== "Fatto");
  // Attività assegnate a chi è collegato, ancora da fare, e quante sono già scadute
  const mie = aperte.filter((a) => a.assegnatarioId === sessione.membroId);
  const mieScadute = mie.filter((a) => eScaduta(a, oggi)).length;
  // Progetti attivi = in corso o a rischio (come nella pagina Progetti)
  const attivi = progetti.filter(
    (p) => p.stato === "In corso" || p.stato === "A rischio",
  ).length;
  // Progetti con la scadenza entro due settimane (14 giorni)
  const nInScadenza = progetti.filter((p) => inScadenza(p, oggi)).length;
  const prossima = aperte
    .filter((a) => a.scadenza && a.scadenza >= oggi)
    .sort((a, b) =>
      (a.scadenza as string).localeCompare(b.scadenza as string),
    )[0];

  return (
    <>
      <h1 className="mb-5 text-[28px] leading-tight font-bold">
        Buongiorno, {primoNome(sessione.nome)}
      </h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <Statistica
          etichetta="Progetti attivi"
          valore={String(attivi)}
          tono="primario"
          href="/progetti"
          descrizioneLink="apri i progetti"
        />
        <Statistica
          etichetta="Progetti in scadenza (14 giorni)"
          valore={String(nInScadenza)}
          tono="attenzione"
          href="/progetti?filtro=in-scadenza"
          descrizioneLink="apri i progetti in scadenza"
        />
        <Statistica
          etichetta="Le mie attività"
          valore={String(mie.length)}
          nota={`${mie.length === 1 ? "attiva" : "attive"} · ${mieScadute} ${mieScadute === 1 ? "scaduta" : "scadute"}`}
          notaErrore={mieScadute > 0}
          href="/le-mie-attivita"
          descrizioneLink="apri le tue attività"
        />
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <MiniCalendario
          eventi={comeEventi(attivita)}
          oggi={oggi}
          prossimo={
            prossima
              ? { titolo: prossima.titolo, data: prossima.scadenza as string }
              : null
          }
        />

        <Promemoria promemoria={promemoria} />
      </div>
    </>
  );
}
