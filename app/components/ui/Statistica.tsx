import Link from "next/link";

// Colori dei riquadri (stessi toni dei badge di stato; il contrasto è sopra 4,5:1)
const toni = {
  neutro: {
    riquadro: "bg-superficie border-bordo hover:border-testo",
    numero: "",
    selezione: "outline-testo",
    hover: "hover:outline-testo",
  },
  primario: {
    riquadro: "bg-primario-chiaro border-primario/30 hover:border-primario",
    numero: "text-primario",
    selezione: "outline-primario",
    hover: "hover:outline-primario",
  },
  successo: {
    riquadro: "bg-successo-sfondo border-successo/30 hover:border-successo",
    numero: "text-successo",
    selezione: "outline-successo",
    hover: "hover:outline-successo",
  },
  attenzione: {
    riquadro:
      "bg-attenzione-sfondo border-attenzione-barra/40 hover:border-attenzione-barra",
    numero: "text-attenzione",
    selezione: "outline-attenzione",
    hover: "hover:outline-attenzione-barra",
  },
  errore: {
    riquadro: "bg-errore-sfondo border-errore/30 hover:border-errore",
    numero: "text-errore",
    selezione: "outline-errore",
    hover: "hover:outline-errore",
  },
};

type StatisticaProps = {
  etichetta: string;
  valore: string;
  errore?: boolean; // numero in rosso
  nota?: string; // riga piccola sotto il numero (es. "2 scadute")
  notaErrore?: boolean; // la nota è in rosso
  href?: string; // se c'è, tutto il riquadro è un link
  descrizioneLink?: string; // letta dagli screen reader dopo il numero (es. "apri i progetti")
  // Se c'è, il riquadro è un bottone-filtro: "selezionata" dice se il filtro è attivo
  onClick?: () => void;
  selezionata?: boolean;
  tono?: keyof typeof toni; // colore del riquadro
};

// Riquadro con un numero grande (es. "Progetti attivi 6")
export default function Statistica({
  etichetta,
  valore,
  errore,
  nota,
  notaErrore,
  href,
  descrizioneLink,
  onClick,
  selezionata,
  tono = "neutro",
}: StatisticaProps) {
  const t = toni[tono];
  const contenuto = (
    <>
      <p className="text-sm text-testo-sec">{etichetta}</p>
      <p
        className={`text-[30px] leading-tight font-bold ${errore ? "text-errore" : t.numero}`}
      >
        {valore}
      </p>
      {nota && (
        <p
          className={`mt-0.5 text-sm ${notaErrore ? "font-semibold text-errore" : "text-testo-sec"}`}
        >
          {nota}
        </p>
      )}
    </>
  );
  const base = `block w-full rounded-xl border p-5 text-left ${t.riquadro}`;

  // Bottone-filtro
  if (onClick) {
    return (
      <button
        type="button"
        aria-pressed={selezionata}
        onClick={onClick}
        className={`${base} ${
          // Selezionato: contorno di 3 px. Passando il mouse: contorno di 2 px
          selezionata
            ? `outline-3 -outline-offset-3 ${t.selezione}`
            : `hover:outline-2 hover:-outline-offset-2 ${t.hover}`
        }`}
      >
        {contenuto}
      </button>
    );
  }

  // Passando il mouse il contorno è di 2 px (come nei riquadri-filtro)
  const alPassaggio = `hover:outline-2 hover:-outline-offset-2 ${t.hover}`;

  // Riquadro-link
  if (href) {
    return (
      <Link href={href} className={`${base} ${alPassaggio}`}>
        {contenuto}
        {descrizioneLink && (
          <span className="sr-only">: {descrizioneLink}</span>
        )}
      </Link>
    );
  }

  // Riquadro solo informativo
  return <div className={base.replace(/ hover:\S+/g, "")}>{contenuto}</div>;
}
