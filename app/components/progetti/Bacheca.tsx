"use client";

import { useState } from "react";
import { eScaduta, formattaOre, oreRestantiAttivita, stati, type Attivita, type Stato } from "../../lib/tipi";
import { formattaData } from "../../lib/date";
import { ContatoreSottoAttivita } from "./SottoAttivita";

type BachecaProps = {
  attivita: Attivita[];
  oggi: string;
  onApri: (id: string) => void;
  onSposta: (id: string, stato: Stato) => void;
  puoSpostare: boolean; // l'ospite può solo guardare
};

// Bacheca Kanban: una colonna per stato; le card si trascinano da una colonna all'altra.
// Le attività aperte con la scadenza passata finiscono da sole nella colonna "Scadute"
// (lo stato nel database non cambia: la colonna si ricalcola a ogni visita).
export default function Bacheca({ attivita, oggi, onApri, onSposta, puoSpostare }: BachecaProps) {
  const [trascinata, setTrascinata] = useState<string | null>(null);
  const [colonnaSopra, setColonnaSopra] = useState<string | null>(null);

  const scadute = attivita.filter((a) => eScaduta(a, oggi));
  const colonne = [
    // La colonna "Scadute" c'è solo quando serve e non accetta card lasciate sopra
    ...(scadute.length > 0 ? [{ id: "scadute", nome: "Scadute", stato: null, voci: scadute }] : []),
    ...stati.map((stato) => ({
      id: stato.toLowerCase().replace(/\s+/g, "-"),
      nome: stato,
      stato,
      voci: attivita.filter((a) => a.stato === stato && !eScaduta(a, oggi)),
    })),
  ];

  return (
    <>
      {puoSpostare && (
        <p className="mb-3 text-sm text-testo-sec">
          Trascina le card per cambiare stato. Da tastiera: apri l&apos;attività con Invio e cambia il campo “Stato”.
          Le attività con la scadenza passata si spostano da sole in “Scadute”.
        </p>
      )}
      <div className={`grid gap-4 ${scadute.length > 0 ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
        {colonne.map(({ id, nome, stato, voci }) => (
          <section
            key={id}
            aria-labelledby={`colonna-${id}`}
            // Le card si possono "lasciare" qui sopra (tranne che in "Scadute")
            onDragOver={(e) => {
              if (stato === null) return;
              e.preventDefault();
              setColonnaSopra(id);
            }}
            onDragLeave={() => setColonnaSopra(null)}
            onDrop={() => {
              if (stato !== null && trascinata !== null) {
                // Se la card è già in questa colonna non serve salvare niente
                const card = attivita.find((a) => a.id === trascinata);
                if (card && card.stato !== stato) onSposta(trascinata, stato);
              }
              setTrascinata(null);
              setColonnaSopra(null);
            }}
            className={`rounded-xl p-2 ${stato === null ? "bg-attenzione-sfondo" : "bg-colonna"} ${
              colonnaSopra === id ? "outline-2 outline-primario" : ""
            }`}
          >
            <div className="flex items-center justify-between px-2.5 py-2 text-[15px] font-bold">
              <h2 id={`colonna-${id}`} className={stato === null ? "text-errore" : ""}>
                {nome}
              </h2>
              <span className="text-testo-sec">{voci.length}</span>
            </div>
            <ul className="min-h-12 space-y-2.5">
              {voci.map((a) => (
                <li
                  key={a.id}
                  draggable={puoSpostare}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", a.id);
                    setTrascinata(a.id);
                  }}
                  onDragEnd={() => {
                    setTrascinata(null);
                    setColonnaSopra(null);
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onApri(a.id)}
                    className={`w-full ${puoSpostare ? "cursor-grab" : ""} rounded-lg border border-bordo bg-superficie p-3.5 text-left hover:border-primario`}
                  >
                    <span className="block text-[15px]">{a.titolo}</span>
                    <span className="mt-1 block text-[13px] text-testo-sec">
                      {a.stato === "Fatto" ? "Chiusa" : "Scadenza"} {formattaData(a.scadenza)} · {a.assegnatario}
                    </span>
                    {stato === null && (
                      <span className="mt-1 block text-[13px] font-bold text-errore">Scaduta · {a.stato}</span>
                    )}
                    {a.ore !== null && a.stato !== "Fatto" && (
                      <span className="mt-1 block text-[13px] font-semibold text-primario">
                        Restano {formattaOre(oreRestantiAttivita(a) ?? 0)} su {formattaOre(a.ore)}
                      </span>
                    )}
                    <span className="mt-1 block">
                      <ContatoreSottoAttivita attivita={a} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
