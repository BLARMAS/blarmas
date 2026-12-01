import Link from "next/link";

// Colori dei riquadri-filtro (stessi toni dei badge di stato; il contrasto è sopra 4,5:1)
const toni = {
  neutro: {
    riquadro: "bg-superficie border-bordo hover:border-testo",
    numero: "",
    selezione: "outline-testo",
  },
  primario: {
    riquadro: "bg-primario-chiaro border-primario/30 hover:border-primario",
    numero: "text-primario",
    selezione: "outline-primario",
  },
  successo: {
    riquadro: "bg-successo-sfondo border-successo/30 hover:border-successo",
    numero: "text-successo",
    selezione: "outline-successo",
  },
  errore: {
    riquadro: "bg-attenzione-sfondo border-errore/30 hover:border-errore",
    numero: "text-errore",
    selezione: "outline-errore",
  },
};

type StatisticaProps = {
  etichetta: string;
  valore: string;
  errore?: boolean; // numero in rosso
  href?: string; // se c'è, tutto il riquadro è un link
  // Se c'è, il riquadro è un bottone-filtro: "selezionata" dice se il filtro è attivo
  onClick?: () => void;
  selezionata?: boolean;
  tono?: keyof typeof toni; // colore del riquadro-filtro
};

// Riquadro con un numero grande (es. "Progetti attivi 6")
export default function Statistica({
  etichetta,
  valore,
  errore,
  href,
  onClick,
  selezionata,
  tono = "neutro",
}: StatisticaProps) {
  const contenuto = (numero: string) => (
    <>
      <p className="text-sm text-testo-sec">{etichetta}</p>
      <p className={`text-[30px] leading-tight font-bold ${numero}`}>
        {valore}
      </p>
    </>
  );

  // Bottone-filtro colorato
  if (onClick) {
    const t = toni[tono];
    return (
      <button
        type="button"
        aria-pressed={selezionata}
        onClick={onClick}
        className={`block w-full rounded-xl border p-5 text-left ${t.riquadro} ${selezionata ? `outline-2 -outline-offset-2 ${t.selezione}` : ""}`}
      >
        {contenuto(t.numero)}
      </button>
    );
  }

  // Riquadro-link
  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-xl border border-bordo bg-superficie p-5 hover:border-primario hover:bg-primario-chiaro"
      >
        {contenuto(errore ? "text-errore" : "")}
        <span className="sr-only">: apri i progetti</span>
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-bordo bg-superficie p-5">
      {contenuto(errore ? "text-errore" : "")}
    </div>
  );
}
