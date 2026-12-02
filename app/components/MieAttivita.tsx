"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { aggiungiGiorni, formattaData } from "../lib/date";
import { creaClientBrowser } from "../lib/supabase/client";
import { eScaduta, type Attivita, type Stato } from "../lib/tipi";
import { useRuoli } from "./SessioneContext";
import Statistica from "./ui/Statistica";
import PannelloAttivita from "./progetti/PannelloAttivita";
import { ContatoreSottoAttivita } from "./progetti/SottoAttivita";

// Colori dello stato (gli stessi del pannello dell'attività)
const statoClasse = {
  "Da fare": "bg-attenzione-sfondo text-attenzione",
  "In corso": "bg-primario-chiaro text-primario",
  Fatto: "bg-successo-sfondo text-successo",
} as const;

// Le attività assegnate a chi è collegato, in ordine di scadenza e filtrabili con i riquadri in alto.
// La matita apre la finestra di modifica (stato, ore, scadenza...).
export default function MieAttivita({
  attivita,
  oggi,
}: {
  attivita: Attivita[];
  oggi: string;
}) {
  const { puoScrivere } = useRuoli();
  const router = useRouter();
  const [apertaId, setApertaId] = useState<string | null>(null); // l'attività aperta nel pannello a destra
  const [errore, setErrore] = useState("");
  const aperta = attivita.find((a) => a.id === apertaId);

  // Cambia lo stato dal pannello e lo salva nel database
  async function cambiaStato(id: string, stato: Stato) {
    if (!puoScrivere) return;
    setErrore("");
    const { error } = await creaClientBrowser()
      .from("attivita")
      .update({ stato })
      .eq("id", id);
    if (error) {
      setErrore(
        "Non è stato possibile cambiare lo stato dell'attività. Riprova.",
      );
      return;
    }
    router.refresh(); // rilegge i dati dal server
  }

  const limite = aggiungiGiorni(oggi, 14); // "In scadenza" = entro 14 giorni, come per i progetti
  const aperte = attivita.filter((a) => a.stato !== "Fatto");

  // Le sezioni dell'elenco: ogni attività sta in una sola
  const sezioni = [
    {
      id: "scadute",
      nome: "Scadute",
      ritardo: true,
      voci: aperte.filter((a) => a.scadenza && a.scadenza < oggi),
    },
    {
      id: "in-scadenza",
      nome: "In scadenza (14 giorni)",
      ritardo: false,
      voci: aperte.filter(
        (a) => a.scadenza && a.scadenza >= oggi && a.scadenza <= limite,
      ),
    },
    {
      id: "piu-avanti",
      nome: "Più avanti",
      ritardo: false,
      voci: aperte.filter((a) => !a.scadenza || a.scadenza > limite),
    },
    {
      id: "completate",
      nome: "Completate",
      ritardo: false,
      voci: attivita.filter((a) => a.stato === "Fatto"),
    },
  ];
  const voci = (id: string) =>
    sezioni.find((x) => x.id === id)?.voci.length ?? 0;

  // I riquadri-filtro, nello stesso ordine e con gli stessi colori della pagina Progetti.
  // "In corso" = non fatte e non scadute; "In scadenza" è una parte di quelle in corso.
  const riquadri = [
    {
      id: "tutte",
      etichetta: "Tutte le attività",
      tono: "neutro",
      valore: attivita.length,
      sezioni: ["scadute", "in-scadenza", "piu-avanti", "completate"],
    },
    {
      id: "in-corso",
      etichetta: "Attività in corso",
      tono: "primario",
      valore: voci("in-scadenza") + voci("piu-avanti"),
      sezioni: ["in-scadenza", "piu-avanti"],
    },
    {
      id: "in-scadenza",
      etichetta: "In scadenza (14 giorni)",
      tono: "attenzione",
      valore: voci("in-scadenza"),
      sezioni: ["in-scadenza"],
    },
    {
      id: "scadute",
      etichetta: "Attività scadute",
      tono: "errore",
      valore: voci("scadute"),
      sezioni: ["scadute"],
    },
    {
      id: "completate",
      etichetta: "Attività completate",
      tono: "successo",
      valore: voci("completate"),
      sezioni: ["completate"],
    },
  ] as const;

  // Il filtro sta nell'indirizzo (?filtro=...): entrando senza filtro si parte sempre dalle attività in corso
  const parametro = useSearchParams().get("filtro");
  const filtro = riquadri.find((r) => r.id === parametro) ?? riquadri[1]; // senza filtro: attività in corso
  function scegli(id: string) {
    window.history.replaceState(
      null,
      "",
      id === "in-corso" ? "/le-mie-attivita" : `/le-mie-attivita?filtro=${id}`,
    );
  }
  // Le attività del filtro, in ordine di scadenza (quelle senza scadenza in fondo)
  const elenco = sezioni
    .filter((x) => (filtro.sezioni as readonly string[]).includes(x.id))
    .flatMap((x) => x.voci)
    .sort(
      (a, b) =>
        (a.scadenza ?? "9999-12-31").localeCompare(
          b.scadenza ?? "9999-12-31",
        ) || a.titolo.localeCompare(b.titolo),
    );

  if (attivita.length === 0) {
    return (
      <p className="rounded-xl border border-bordo bg-superficie p-5 text-testo-sec">
        Non hai attività assegnate. Quando te ne assegnano una, la trovi qui.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Riquadri-filtro: cliccandone uno si vede solo quel gruppo */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {riquadri.map((r) => (
          <Statistica
            key={r.id}
            etichetta={r.etichetta}
            valore={String(r.valore)}
            tono={r.tono}
            onClick={() => scegli(r.id)}
            selezionata={filtro.id === r.id}
          />
        ))}
      </div>

      <p role="alert" className="text-sm text-errore">
        {errore}
      </p>
      {elenco.length === 0 ? (
        <p className="rounded-xl border border-bordo bg-superficie p-5 text-testo-sec">
          Nessuna attività corrisponde al filtro scelto.
        </p>
      ) : (
        // Un unico elenco in ordine di scadenza: le prime sono le più vicine (o già scadute)
        <ul
          className="space-y-2.5"
          aria-label="Le mie attività, in ordine di scadenza"
        >
          {elenco.map((v) => {
            const scaduta = eScaduta(v, oggi);
            return (
              <li key={v.id}>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-bordo bg-superficie px-5 py-3 text-[15px]">
                  <div className="min-w-[200px] flex-1">
                    <p
                      className={`font-medium ${v.stato === "Fatto" ? "text-testo-sec line-through" : ""}`}
                    >
                      {v.titolo}
                    </p>
                    <p className="mt-0.5 text-[13px] text-testo-sec">
                      Progetto:{" "}
                      <span className="font-semibold text-testo">
                        {v.progettoNome}
                      </span>
                    </p>
                    <ContatoreSottoAttivita attivita={v} />
                  </div>
                  {/* Stato e scadenza: due etichette arrotondate, della stessa altezza e vicine tra loro */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex h-7 w-[80px] shrink-0 items-center justify-center rounded-full px-2 text-[13px] font-bold ${statoClasse[v.stato]}`}
                    >
                      {v.stato}
                    </span>
                    <span
                      className={`inline-flex h-7 w-[140px] shrink-0 items-center justify-center gap-1 rounded-full px-2 text-[13px] font-bold ${
                        scaduta
                          ? "bg-errore-sfondo text-errore"
                          : "bg-colonna text-testo"
                      }`}
                    >
                      {/* Scaduta e non completata: "Scaduta" e la data, senza ripeterlo */}
                      <span className="font-normal">
                        {scaduta ? "Scaduta" : "Scadenza"}
                      </span>{" "}
                      {formattaData(v.scadenza)}
                    </span>
                  </div>
                  {puoScrivere && (
                    // Solo l'icona (matita): il nome per gli screen reader è nel testo nascosto
                    <button
                      type="button"
                      onClick={() => setApertaId(v.id)}
                      title="Modifica"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primario-chiaro text-primario hover:bg-primario hover:text-white"
                    >
                      <svg
                        width="18"
                        height="18"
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
                      <span className="sr-only">Modifica {v.titolo}</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Pannello a destra con il dettaglio: stato, ore (con "Modifica"), scadenza, ecc. */}
      {aperta && (
        <PannelloAttivita
          attivita={aperta}
          oggi={oggi}
          onChiudi={() => setApertaId(null)}
          onCambiaStato={cambiaStato}
        />
      )}
    </div>
  );
}
