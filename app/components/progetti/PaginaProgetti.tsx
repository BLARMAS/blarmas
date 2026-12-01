"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { formattaData } from "../../lib/date";
import {
  formattaEffort,
  formattaOre,
  inScadenza,
  type Progetto,
  type StatoProgetto,
} from "../../lib/tipi";
import Badge from "../ui/Badge";
import BarraProgresso from "../ui/BarraProgresso";
import Statistica from "../ui/Statistica";
import TitoloPagina from "../ui/TitoloPagina";
import NuovoProgetto from "./NuovoProgetto";

const tonoStato = {
  "In corso": "primario",
  "A rischio": "attenzione",
  Scaduto: "errore",
  Completato: "successo",
} as const;
const coloreBarra: Record<StatoProgetto, string> = {
  "In corso": "bg-primario",
  "A rischio": "bg-attenzione-barra",
  Scaduto: "bg-errore",
  Completato: "bg-successo",
};

export type Filtro =
  "tutti" | "attivi" | "in-scadenza" | "scaduti" | "completati";
const filtriValidi: Filtro[] = [
  "tutti",
  "attivi",
  "in-scadenza",
  "scaduti",
  "completati",
];

type Props = {
  progetti: Progetto[];
  oggi: string;
};

// Contenuto della pagina Progetti (i dati arrivano dal server)
export default function PaginaProgetti({ progetti, oggi }: Props) {
  // Il filtro sta nell'indirizzo (?filtro=...): un link può portare già su un filtro, mentre
  // entrando in Progetti senza filtro si parte sempre dai progetti attivi, qualunque cosa si fosse scelto prima.
  const parametro = useSearchParams().get("filtro");
  const filtro = filtriValidi.find((f) => f === parametro) ?? "attivi";

  // Cliccando un riquadro si vedono solo quei progetti; "Tutti" li mostra tutti.
  // L'indirizzo si aggiorna senza ricaricare la pagina.
  function scegli(f: Filtro) {
    window.history.replaceState(
      null,
      "",
      f === "attivi" ? "/progetti" : `/progetti?filtro=${f}`,
    );
  }

  // "In scadenza" è una parte dei progetti attivi: un progetto vicino alla scadenza è anche attivo
  const sceglie: Record<Exclude<Filtro, "tutti">, (p: Progetto) => boolean> = {
    "in-scadenza": (p) => inScadenza(p, oggi),
    scaduti: (p) => p.stato === "Scaduto",
    completati: (p) => p.stato === "Completato",
    // Attivi = in corso o a rischio, anche quando la scadenza è vicina
    attivi: (p) => p.stato === "In corso" || p.stato === "A rischio",
  };
  const conta = (f: Exclude<Filtro, "tutti">) =>
    progetti.filter(sceglie[f]).length;
  const visibili =
    filtro === "tutti" ? progetti : progetti.filter(sceglie[filtro]);

  // I riquadri-filtro: etichetta, colore e numero
  const riquadri: {
    filtro: Filtro;
    etichetta: string;
    tono: "neutro" | "primario" | "attenzione" | "errore" | "successo";
    valore: number;
  }[] = [
    {
      filtro: "tutti",
      etichetta: "Tutti i progetti",
      tono: "neutro",
      valore: progetti.length,
    },
    {
      filtro: "attivi",
      etichetta: "Progetti attivi",
      tono: "primario",
      valore: conta("attivi"),
    },
    {
      filtro: "in-scadenza",
      etichetta: "In scadenza (14 giorni)",
      tono: "attenzione",
      valore: conta("in-scadenza"),
    },
    {
      filtro: "scaduti",
      etichetta: "Progetti scaduti",
      tono: "errore",
      valore: conta("scaduti"),
    },
    {
      filtro: "completati",
      etichetta: "Progetti completati",
      tono: "successo",
      valore: conta("completati"),
    },
  ];

  return (
    <>
      <TitoloPagina titolo="Progetti" azione={<NuovoProgetto />} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {riquadri.map((r) => (
          <Statistica
            key={r.filtro}
            etichetta={r.etichetta}
            valore={String(r.valore)}
            tono={r.tono}
            onClick={() => scegli(r.filtro)}
            selezionata={filtro === r.filtro}
          />
        ))}
      </div>

      {/* Annuncia agli screen reader quanti progetti si vedono dopo aver scelto un filtro */}
      <p role="status" className="mt-4 text-sm text-testo-sec">
        {filtro !== "tutti" &&
          `Mostrati ${visibili.length} ${visibili.length === 1 ? "progetto" : "progetti"} su ${progetti.length}.`}
      </p>

      {progetti.length === 0 ? (
        <p className="mt-5 rounded-xl border border-bordo bg-superficie p-5 text-testo-sec">
          Non ci sono ancora progetti. Crea il primo con il bottone &quot;Nuovo
          progetto&quot;.
        </p>
      ) : visibili.length === 0 ? (
        <p className="mt-2 rounded-xl border border-bordo bg-superficie p-5 text-testo-sec">
          Nessun progetto corrisponde al filtro scelto.
        </p>
      ) : (
        <ul className="mt-2 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibili.map((p) => (
            // Tutta la card è cliccabile grazie al link che si allarga (after:absolute)
            <li
              key={p.id}
              className="relative rounded-xl border border-bordo bg-superficie p-5 hover:border-primario"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold">
                  <Link
                    href={`/progetti/${p.id}`}
                    className="after:absolute after:inset-0 after:rounded-xl"
                  >
                    {p.nome}
                  </Link>
                </h2>
                {/* Se la scadenza è vicina l'etichetta è "In scadenza" (al posto di "In corso" o "A rischio") */}
                {inScadenza(p, oggi) ? (
                  <Badge testo="In scadenza" tono="attenzione" />
                ) : (
                  <Badge testo={p.stato} tono={tonoStato[p.stato]} />
                )}
              </div>
              <div className="mt-3">
                <BarraProgresso
                  percentuale={p.avanzamento}
                  colore={coloreBarra[p.stato]}
                  etichetta={`Avanzamento ${p.nome}`}
                />
              </div>
              <p className="mt-2 flex justify-between text-sm text-testo-sec">
                <span>{p.avanzamento}% completato</span>
                <span>
                  {p.inizio && p.scadenza
                    ? `Dal ${formattaData(p.inizio)} al ${formattaData(p.scadenza)}`
                    : p.scadenza
                      ? `Scadenza ${formattaData(p.scadenza)}`
                      : "Senza scadenza"}
                </span>
              </p>
              {p.ore !== null && p.oreRestanti !== null && (
                <p className="mt-1 text-sm text-testo-sec">
                  Restano {formattaOre(p.oreRestanti)} su{" "}
                  {formattaEffort(p.ore)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
