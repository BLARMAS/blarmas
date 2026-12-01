"use client";

import { useRef, useState } from "react";
import { useMenuATendina } from "../ui/useMenuATendina";

// Bottone con l'elenco delle notifiche che si apre sotto.
// Per ora non c'è ancora nessun sistema di notifiche: l'elenco è sempre vuoto.
export default function Notifiche() {
  const [aperte, setAperte] = useState(false);

  // Serve a sapere dove si trova il riquadro, per capire se un clic è "fuori"
  const riquadroRef = useRef<HTMLDivElement>(null);
  const bottoneRef = useRef<HTMLButtonElement>(null);

  // Esc, clic fuori e Tab fuori (vedi useMenuATendina)
  useMenuATendina(aperte, () => setAperte(false), riquadroRef, bottoneRef);

  return (
    <div ref={riquadroRef} className="relative">
      <button
        ref={bottoneRef}
        type="button"
        aria-controls="riquadro-notifiche"
        aria-label="Notifiche, nessuna nuova"
        aria-expanded={aperte}
        onClick={() => setAperte(!aperte)}
        className="flex h-11 min-w-11 items-center justify-center rounded-lg bg-admin-campo px-3 text-sm font-semibold text-white hover:bg-admin-bordo"
      >
        0
      </button>

      {aperte && (
        <div id="riquadro-notifiche" className="absolute top-13 right-0 z-40 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl border border-bordo bg-superficie p-4 text-testo shadow-lg">
          <p className="font-bold">Notifiche</p>
          <p className="mt-2 text-sm text-testo-sec">Nessuna notifica. Le novità compariranno qui.</p>
        </div>
      )}
    </div>
  );
}
