"use client";

import { useState } from "react";
import Link from "next/link";
import { formattaData } from "../../lib/date";
import {
  formattaEffort,
  formattaOre,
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

type Props = {
  progetti: Progetto[];
};

// Contenuto della pagina Progetti (i dati arrivano dal server)
export default function PaginaProgetti({ progetti }: Props) {
  // I tre numeri non si sovrappongono: attivi (in corso o a rischio), scaduti e completati
  const attivi = progetti.filter(
    (p) => p.stato === "In corso" || p.stato === "A rischio",
  ).length;
  const scaduti = progetti.filter((p) => p.stato === "Scaduto").length;
  const completati = progetti.filter((p) => p.stato === "Completato").length;

  // Cliccando un riquadro si vedono solo quei progetti; "Tutti" li mostra tutti
  const [filtro, setFiltro] = useState<
    "attivi" | "scaduti" | "completati" | null
  >("attivi"); // all'apertura si vedono i progetti attivi
  const statiDelFiltro = {
    attivi: ["In corso", "A rischio"],
    scaduti: ["Scaduto"],
    completati: ["Completato"],
  };
  const visibili = filtro
    ? progetti.filter((p) => statiDelFiltro[filtro].includes(p.stato))
    : progetti;
  const scegli = (f: "attivi" | "scaduti" | "completati" | null) =>
    setFiltro(f);

  return (
    <>
      <TitoloPagina titolo="Progetti" azione={<NuovoProgetto />} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Statistica
          etichetta="Tutti i progetti"
          valore={String(progetti.length)}
          tono="neutro"
          onClick={() => scegli(null)}
          selezionata={filtro === null}
        />
        <Statistica
          etichetta="Progetti attivi"
          valore={String(attivi)}
          tono="primario"
          onClick={() => scegli("attivi")}
          selezionata={filtro === "attivi"}
        />
        <Statistica
          etichetta="Progetti scaduti"
          valore={String(scaduti)}
          errore={scaduti > 0}
          tono="errore"
          onClick={() => scegli("scaduti")}
          selezionata={filtro === "scaduti"}
        />
        <Statistica
          etichetta="Progetti completati"
          valore={String(completati)}
          tono="successo"
          onClick={() => scegli("completati")}
          selezionata={filtro === "completati"}
        />
      </div>

      {/* Annuncia agli screen reader quanti progetti si vedono dopo aver scelto un filtro */}
      <p role="status" className="mt-4 text-sm text-testo-sec">
        {filtro &&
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
                <Badge testo={p.stato} tono={tonoStato[p.stato]} />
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
