"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { creaClientBrowser } from "../../lib/supabase/client";
import {
  eScaduta,
  formattaOre,
  formattaOreEGiorni,
  iniziali,
  oreRestantiAttivita,
  stati,
  type Attivita,
  type Stato,
} from "../../lib/tipi";
import { formattaData } from "../../lib/date";
import { useRuoli } from "../SessioneContext";
import Badge from "../ui/Badge";
import BarraProgresso from "../ui/BarraProgresso";
import Bottone from "../ui/Bottone";
import FinestraConferma from "../ui/FinestraConferma";
import { useBloccoFocus } from "../ui/useBloccoFocus";
import { FinestraNuovaAttivita } from "./NuovaAttivita";
import SezioneSottoAttivita from "./SottoAttivita";

type PannelloProps = {
  attivita: Attivita;
  oggi: string;
  onChiudi: () => void;
  onCambiaStato: (id: string, stato: Stato) => void;
};

// Le ore che restano. Se si superano le ore assegnate lo dice.
function testoRestanti(a: Attivita) {
  const restanti = oreRestantiAttivita(a);
  if (restanti === null) return "—";
  if (a.oreConsumate > a.ore!)
    return `Superate di ${formattaOre(a.oreConsumate - a.ore!)}`;
  if (a.stato === "Fatto") return "0 h (attività conclusa)";
  return formattaOreEGiorni(restanti);
}

const tonoStato = {
  "Da fare": "attenzione",
  "In corso": "primario",
  Fatto: "successo",
} as const;

// Pannello laterale con il dettaglio di un'attività
export default function PannelloAttivita({
  attivita,
  oggi,
  onChiudi,
  onCambiaStato,
}: PannelloProps) {
  const router = useRouter();
  const percorso = usePathname();
  const paginaProgetto = `/progetti/${attivita.progettoId}`;
  const { puoScrivere } = useRuoli();
  const [finestra, setFinestra] = useState<"modifica" | "elimina" | null>(null);
  const chiudiRef = useRef<HTMLButtonElement>(null);
  const pannelloRef = useRef<HTMLElement>(null);
  const idTitolo = useId();
  useBloccoFocus(pannelloRef); // Tab resta dentro il pannello

  // Valori calcolati per la grafica
  const scaduta = eScaduta(attivita, oggi);
  const oreSuperate =
    attivita.ore !== null && attivita.oreConsumate > attivita.ore;
  const percentualeOre =
    attivita.ore !== null && attivita.ore > 0
      ? Math.min(100, Math.round((attivita.oreConsumate / attivita.ore) * 100))
      : 0;
  // All'apertura il focus va sul bottone di chiusura (una sola volta)
  // Alla chiusura il focus torna alla card o alla riga che l'ha aperto
  useEffect(() => {
    const aperto = document.activeElement as HTMLElement | null;
    chiudiRef.current?.focus();
    return () => aperto?.focus();
  }, []);

  // Con Esc il pannello si chiude
  useEffect(() => {
    // Se sopra al pannello c'è una finestra (modifica/elimina), Esc chiude solo quella
    const chiudi = (e: KeyboardEvent) =>
      e.key === "Escape" &&
      document.querySelectorAll('[aria-modal="true"]').length === 1 &&
      onChiudi();
    window.addEventListener("keydown", chiudi);
    return () => window.removeEventListener("keydown", chiudi);
  }, [onChiudi]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Sfondo scuro: un clic fuori dal pannello lo chiude */}
      <button
        type="button"
        aria-label="Chiudi il pannello"
        tabIndex={-1}
        onClick={onChiudi}
        className="absolute inset-0 bg-black/30"
      />

      <aside
        ref={pannelloRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitolo}
        className="relative h-full w-full max-w-[480px] overflow-y-auto bg-superficie p-6 shadow-xl sm:p-7"
      >
        {/* Intestazione: nome del progetto e bottone per chiudere */}
        <div className="flex items-start justify-between gap-3">
          <p className="pt-2.5 text-sm text-testo-sec">
            Progetto:{" "}
            {/* Il nome è un link alla pagina del progetto (se siamo già lì resta solo testo) */}
            {percorso === paginaProgetto ? (
              <span className="font-semibold text-testo">
                {attivita.progettoNome}
              </span>
            ) : (
              <Link
                href={paginaProgetto}
                className="font-semibold text-primario underline hover:text-primario-scuro"
              >
                {attivita.progettoNome}
              </Link>
            )}
          </p>
          <button
            ref={chiudiRef}
            type="button"
            onClick={onChiudi}
            aria-label="Chiudi"
            className="-mt-1 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xl text-testo-sec hover:bg-sfondo"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <h2 id={idTitolo} className="mt-1 text-[24px] leading-tight font-bold">
          {attivita.titolo}
        </h2>

        {/* Etichette di colpo d'occhio: stato, priorità ed eventuale scadenza passata */}
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge testo={attivita.stato} tono={tonoStato[attivita.stato]} />
          <Badge
            testo={`Priorità ${attivita.priorita.toLowerCase()}`}
            tono={attivita.priorita === "Alta" ? "errore" : "primario"}
          />
          {scaduta && <Badge testo="Scaduta" tono="errore" />}
        </div>

        {/* Stato: si cambia da qui */}
        <div className="mt-5">
          <label htmlFor="stato-attivita" className="text-sm font-semibold">
            Stato
          </label>
          <select
            id="stato-attivita"
            value={attivita.stato}
            onChange={(e) =>
              onCambiaStato(attivita.id, e.target.value as Stato)
            }
            disabled={!puoScrivere}
            className="mt-1.5 h-11 w-full rounded-lg border border-bordo-campo bg-superficie px-3 text-[15px]"
          >
            {stati.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Date */}
        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-sfondo p-3.5">
            <dt className="text-xs font-semibold text-testo-sec">Inizio</dt>
            <dd className="mt-0.5 text-[15px] font-semibold">
              {attivita.inizio
                ? formattaData(attivita.inizio, "lunga")
                : "Non indicato"}
            </dd>
          </div>
          <div
            className={`rounded-xl p-3.5 ${scaduta ? "bg-errore-sfondo" : "bg-sfondo"}`}
          >
            <dt className="text-xs font-semibold text-testo-sec">
              {scaduta ? "Scaduta il" : "Scadenza"}
            </dt>
            <dd
              className={`mt-0.5 text-[15px] font-semibold ${scaduta ? "text-errore" : ""}`}
            >
              {formattaData(attivita.scadenza, "lunga")}
            </dd>
          </div>
        </dl>

        {/* Persona assegnata, con le iniziali in un cerchio */}
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-sfondo p-3.5">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-avatar text-xs font-bold text-admin"
          >
            {iniziali(attivita.assegnatario)}
          </span>
          <p className="text-[15px]">
            <span className="block text-xs font-semibold text-testo-sec">
              Assegnata a
            </span>
            <span className="font-semibold">{attivita.assegnatario}</span>
          </p>
        </div>

        {/* Ore: effort, consumate e restanti, con la barra di avanzamento */}
        <section
          aria-labelledby={`${idTitolo}-ore`}
          className="mt-5 rounded-xl border border-bordo p-4"
        >
          <h3 id={`${idTitolo}-ore`} className="text-[15px] font-bold">
            Ore
          </h3>
          {attivita.ore !== null && (
            <div className="mt-2.5">
              <BarraProgresso
                percentuale={percentualeOre}
                colore={oreSuperate ? "bg-errore" : "bg-primario"}
                etichetta="Ore consumate sul totale assegnato"
              />
            </div>
          )}
          <dl className="mt-3 grid grid-cols-3 gap-2 text-[15px]">
            <div>
              <dt className="text-xs text-testo-sec">Effort</dt>
              <dd className="font-semibold">
                {attivita.ore !== null
                  ? formattaOreEGiorni(attivita.ore)
                  : "Non indicato"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-testo-sec">Consumate</dt>
              <dd className="font-semibold">
                {attivita.oreConsumate > 0
                  ? formattaOreEGiorni(attivita.oreConsumate)
                  : "Nessuna"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-testo-sec">Restanti</dt>
              <dd
                className={`font-bold ${oreSuperate ? "text-errore" : "text-primario"}`}
              >
                {testoRestanti(attivita)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Etichette come "pillole" */}
        {attivita.etichette.length > 0 && (
          <section aria-labelledby={`${idTitolo}-etichette`} className="mt-5">
            <h3 id={`${idTitolo}-etichette`} className="text-[15px] font-bold">
              Etichette
            </h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {attivita.etichette.map((e) => (
                <li
                  key={e}
                  className="rounded-full bg-colonna px-3 py-1 text-sm font-semibold text-testo"
                >
                  {e}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby={`${idTitolo}-descrizione`} className="mt-5">
          <h3 id={`${idTitolo}-descrizione`} className="text-[15px] font-bold">
            Descrizione
          </h3>
          <p className="mt-1.5 rounded-xl bg-sfondo p-3.5 text-[15px] text-testo-sec">
            {attivita.descrizione || "Nessuna descrizione."}
          </p>
        </section>

        {puoScrivere && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-bordo pt-5">
            <Bottone onClick={() => setFinestra("modifica")}>Modifica</Bottone>
            <Bottone variante="neutro" onClick={() => setFinestra("elimina")}>
              Elimina
            </Bottone>
          </div>
        )}

        <SezioneSottoAttivita attivita={attivita} oggi={oggi} />

        <section aria-labelledby={`${idTitolo}-commenti`} className="mt-5">
          <h3 id={`${idTitolo}-commenti`} className="text-[15px] font-bold">
            Commenti
          </h3>
          <p className="mt-1 text-[15px] text-testo-sec">
            Disponibili prossimamente.
          </p>
        </section>
      </aside>

      {finestra === "modifica" && (
        <FinestraNuovaAttivita
          attivita={attivita}
          onChiudi={() => setFinestra(null)}
        />
      )}
      {finestra === "elimina" && (
        <FinestraConferma
          titolo="Eliminare l'attività?"
          testo={`Stai per eliminare “${attivita.titolo}”. L'operazione non si può annullare.`}
          etichettaConferma="Elimina attività"
          onConferma={async () => {
            const { error } = await creaClientBrowser()
              .from("attivita")
              .delete()
              .eq("id", attivita.id);
            if (error)
              return "Non è stato possibile eliminare l'attività. Riprova.";
            onChiudi();
            router.refresh(); // rilegge i dati dal server: l'attività non c'è più
            return null;
          }}
          onChiudi={() => setFinestra(null)}
        />
      )}
    </div>
  );
}
