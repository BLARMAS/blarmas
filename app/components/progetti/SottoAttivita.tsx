"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formattaData } from "../../lib/date";
import { creaClientBrowser } from "../../lib/supabase/client";
import { eScaduta, stati, type Attivita, type Stato } from "../../lib/tipi";
import { useRuoli, useSessione } from "../SessioneContext";
import Badge from "../ui/Badge";
import BarraProgresso from "../ui/BarraProgresso";
import Bottone from "../ui/Bottone";
import FinestraConferma from "../ui/FinestraConferma";
import { FinestraNuovaAttivita } from "./NuovaAttivita";

// Stessi colori dello stato usati nel resto dell'app
const tonoStato = {
  "Da fare": "attenzione",
  "In corso": "primario",
  Fatto: "successo",
} as const;

// "2 di 5": quante sotto-attività sono fatte sul totale (null se non ce ne sono)
export function conteggioSottoAttivita(a: Attivita) {
  if (a.sottoAttivita.length === 0) return null;
  return {
    fatte: a.sottoAttivita.filter((s) => s.stato === "Fatto").length,
    totale: a.sottoAttivita.length,
  };
}

// Riga piccola per card ed elenchi: "Sotto-attività 2/5"
export function ContatoreSottoAttivita({ attivita }: { attivita: Attivita }) {
  const c = conteggioSottoAttivita(attivita);
  if (!c) return null;
  return (
    <span className="block text-[13px] text-testo-sec">
      Sotto-attività{" "}
      <span className="font-semibold text-testo">
        {c.fatte}/{c.totale}
      </span>
      <span className="sr-only"> completate</span>
    </span>
  );
}

const iconaMatita = (
  <svg
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M13.5 3.5l3 3M3 17l.8-3.6L14.2 3a1.4 1.4 0 012 0l.8.8a1.4 1.4 0 010 2L6.6 16.2 3 17z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const iconaCestino = (
  <svg
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6M8.5 9v4.5M11.5 9v4.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const bottoneIcona =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-testo-sec hover:bg-sfondo hover:text-testo";

// La sezione "Sotto-attività" nel dettaglio di un'attività: elenco, aggiunta, modifica, eliminazione
export default function SezioneSottoAttivita({
  attivita,
  oggi,
}: {
  attivita: Attivita;
  oggi: string;
}) {
  const router = useRouter();
  const { puoScrivere } = useRuoli();
  const [finestra, setFinestra] = useState<
    { tipo: "nuova" } | { tipo: "modifica" | "elimina"; sotto: Attivita } | null
  >(null);
  const [errore, setErrore] = useState("");
  const { sottoAttivitaDisponibili } = useSessione();
  const conteggio = conteggioSottoAttivita(attivita);

  // Cambia lo stato di una sotto-attività direttamente dall'elenco
  async function cambiaStato(sotto: Attivita, stato: Stato) {
    setErrore("");
    const { error } = await creaClientBrowser()
      .from("attivita")
      .update({ stato })
      .eq("id", sotto.id);
    if (error) {
      setErrore("Non è stato possibile cambiare lo stato. Riprova.");
      return;
    }
    router.refresh();
  }

  // Senza la migrazione sul database le sotto-attività non esistono ancora: si vede il segnaposto di prima
  if (!sottoAttivitaDisponibili) {
    return (
      <section aria-labelledby="titolo-sotto-attivita" className="mt-5">
        <h3 id="titolo-sotto-attivita" className="text-[15px] font-bold">
          Sotto-attività
        </h3>
        <p className="mt-1 text-[15px] text-testo-sec">Disponibili prossimamente.</p>
      </section>
    );
  }


  return (
    <section
      aria-labelledby="titolo-sotto-attivita"
      className="mt-5 rounded-xl border border-bordo p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id="titolo-sotto-attivita" className="text-[15px] font-bold">
          Sotto-attività
          {conteggio && (
            <span className="ml-2 font-normal text-testo-sec">
              {conteggio.fatte} di {conteggio.totale} completate
            </span>
          )}
        </h3>
        {puoScrivere && (
          <Bottone
            variante="neutro"
            onClick={() => setFinestra({ tipo: "nuova" })}
          >
            Aggiungi
          </Bottone>
        )}
      </div>

      {conteggio && (
        <div className="mt-2.5">
          <BarraProgresso
            percentuale={Math.round((conteggio.fatte / conteggio.totale) * 100)}
            colore="bg-successo"
            etichetta="Sotto-attività completate"
          />
        </div>
      )}

      <p role="alert" className="mt-2 text-sm text-errore">
        {errore}
      </p>

      {attivita.sottoAttivita.length === 0 ? (
        <p className="mt-2 text-[15px] text-testo-sec">
          Nessuna sotto-attività.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {attivita.sottoAttivita.map((s) => {
            const scaduta = eScaduta(s, oggi);
            return (
              <li key={s.id} className="rounded-xl bg-sfondo p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={`text-[15px] font-semibold ${s.stato === "Fatto" ? "text-testo-sec line-through" : ""}`}
                  >
                    {s.titolo}
                  </p>
                  {puoScrivere && (
                    <div className="-mt-2 -mr-2 flex shrink-0">
                      <button
                        type="button"
                        title="Modifica"
                        onClick={() =>
                          setFinestra({ tipo: "modifica", sotto: s })
                        }
                        className={bottoneIcona}
                      >
                        {iconaMatita}
                        <span className="sr-only">Modifica {s.titolo}</span>
                      </button>
                      <button
                        type="button"
                        title="Elimina"
                        onClick={() =>
                          setFinestra({ tipo: "elimina", sotto: s })
                        }
                        className={bottoneIcona}
                      >
                        {iconaCestino}
                        <span className="sr-only">Elimina {s.titolo}</span>
                      </button>
                    </div>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-testo-sec">
                  {puoScrivere ? (
                    <>
                      <label htmlFor={`stato-${s.id}`} className="sr-only">
                        Stato di {s.titolo}
                      </label>
                      <select
                        id={`stato-${s.id}`}
                        value={s.stato}
                        onChange={(e) =>
                          cambiaStato(s, e.target.value as Stato)
                        }
                        className="h-9 rounded-lg border border-bordo-campo bg-superficie px-2 text-[13px] text-testo"
                      >
                        {stati.map((stato) => (
                          <option key={stato}>{stato}</option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <Badge testo={s.stato} tono={tonoStato[s.stato]} />
                  )}
                  <span>{s.assegnatario}</span>
                  <span className={scaduta ? "font-bold text-errore" : ""}>
                    {scaduta ? "Scaduta" : "Scadenza"}{" "}
                    {formattaData(s.scadenza)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {finestra?.tipo === "nuova" && (
        <FinestraNuovaAttivita
          padre={attivita}
          onChiudi={() => setFinestra(null)}
        />
      )}
      {finestra?.tipo === "modifica" && (
        <FinestraNuovaAttivita
          attivita={finestra.sotto}
          onChiudi={() => setFinestra(null)}
        />
      )}
      {finestra?.tipo === "elimina" && (
        <FinestraConferma
          titolo="Eliminare la sotto-attività?"
          testo={`Stai per eliminare “${finestra.sotto.titolo}”. L'operazione non si può annullare.`}
          etichettaConferma="Elimina sotto-attività"
          onConferma={async () => {
            const { error } = await creaClientBrowser()
              .from("attivita")
              .delete()
              .eq("id", finestra.sotto.id);
            if (error)
              return "Non è stato possibile eliminare la sotto-attività. Riprova.";
            router.refresh();
            setFinestra(null);
            return null;
          }}
          onChiudi={() => setFinestra(null)}
        />
      )}
    </section>
  );
}
