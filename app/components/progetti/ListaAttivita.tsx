import {
  eScaduta,
  formattaOre,
  oreRestantiAttivita,
  type Attivita,
} from "../../lib/tipi";
import { formattaData } from "../../lib/date";
import { Cella, Tabella } from "../ui/Tabella";
import { ContatoreSottoAttivita } from "./SottoAttivita";

const coloreStato = {
  "Da fare": "",
  "In corso": "font-bold text-primario",
  Fatto: "font-bold text-successo",
};

// Vista a lista: una riga per attività
export default function ListaAttivita({
  attivita,
  oggi,
  onApri,
}: {
  attivita: Attivita[];
  oggi: string;
  onApri: (id: string) => void;
}) {
  if (attivita.length === 0) {
    return (
      <p className="rounded-xl border border-bordo bg-superficie p-5 text-testo-sec">
        Nessuna attività corrisponde ai filtri.
      </p>
    );
  }

  const scadute = attivita.filter((a) => eScaduta(a, oggi));
  const altre = attivita.filter((a) => !eScaduta(a, oggi));

  // Una tabella con le righe date
  const tabella = (righe: Attivita[]) => (
    <Tabella
      intestazioni={[
        "Attività",
        "Stato",
        "Assegnata a",
        "Scadenza",
        "Priorità",
      ]}
    >
      {righe.map((a) => (
        <tr key={a.id}>
          <Cella>
            <button
              type="button"
              onClick={() => onApri(a.id)}
              className="min-h-11 text-left font-medium hover:text-primario hover:underline"
            >
              {a.titolo}
            </button>
            {a.ore !== null && a.stato !== "Fatto" && (
              <span className="block text-[13px] font-semibold text-primario">
                Restano {formattaOre(oreRestantiAttivita(a) ?? 0)} su{" "}
                {formattaOre(a.ore)}
              </span>
            )}
            <ContatoreSottoAttivita attivita={a} />
          </Cella>
          <Cella className={coloreStato[a.stato]}>{a.stato}</Cella>
          <Cella>{a.assegnatario}</Cella>
          <Cella className={eScaduta(a, oggi) ? "font-bold text-errore" : ""}>
            {formattaData(a.scadenza)}
            {eScaduta(a, oggi) && (
              <span className="block text-[13px]">Scaduta</span>
            )}
          </Cella>
          <Cella>{a.priorita}</Cella>
        </tr>
      ))}
    </Tabella>
  );

  // Le scadute stanno in una sezione a parte, sopra alle altre
  if (scadute.length === 0) return tabella(altre);
  return (
    <div className="space-y-6">
      <section aria-labelledby="lista-scadute">
        <h2 id="lista-scadute" className="mb-2 text-base font-bold text-errore">
          Scadute ({scadute.length})
        </h2>
        {tabella(scadute)}
      </section>
      {altre.length > 0 && (
        <section aria-labelledby="lista-altre">
          <h2 id="lista-altre" className="mb-2 text-base font-bold">
            Altre attività ({altre.length})
          </h2>
          {tabella(altre)}
        </section>
      )}
    </div>
  );
}
