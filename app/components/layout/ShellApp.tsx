"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Sessione } from "../../lib/tipi";
import { SessioneProvider } from "../SessioneContext";
import BarraAdmin from "./BarraAdmin";
import Sidebar from "./Sidebar";

const linkSalto =
  "fixed top-2 left-2 z-50 inline-flex min-h-11 -translate-y-[200%] items-center rounded-lg bg-white px-4 text-sm font-semibold text-admin shadow-lg focus:translate-y-0";

// Mette insieme barra in alto, sidebar a sinistra e contenuto a destra.
export default function ShellApp({ sessione, children }: { sessione: Sessione; children: React.ReactNode }) {
  // useState = "memoria" del componente: qui ricorda se il menu è aperto (schermo stretto)
  const [menuAperto, setMenuAperto] = useState(false);
  const percorso = usePathname();
  const contenutoRef = useRef<HTMLElement>(null);
  const primaVolta = useRef(true);

  // Cambiando pagina il focus passa al contenuto: chi usa la tastiera riparte da lì, non dalla sidebar
  useEffect(() => {
    if (primaVolta.current) {
      primaVolta.current = false;
      return;
    }
    contenutoRef.current?.focus({ preventScroll: true });
  }, [percorso]);

  // "Vai al menu": porta il focus sulla prima voce. Su schermo stretto il menu è chiuso, quindi prima lo apre.
  function vaiAlMenu(e: React.MouseEvent) {
    e.preventDefault();
    const prima = () => document.querySelector<HTMLElement>("#menu-principale a");
    prima()?.focus();
    if (document.activeElement !== prima()) {
      setMenuAperto(true);
      requestAnimationFrame(() => prima()?.focus()); // aspetta che il menu sia comparso
    }
  }

  function vaiAllaRicerca(e: React.MouseEvent) {
    e.preventDefault();
    document.getElementById("ricerca")?.focus();
  }

  // Con Esc il menu (schermo stretto) si chiude e il focus torna al bottone che l'ha aperto
  useEffect(() => {
    if (!menuAperto) return;
    const conEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuAperto(false);
      document.getElementById("bottone-menu")?.focus();
    };
    window.addEventListener("keydown", conEsc);
    return () => window.removeEventListener("keydown", conEsc);
  }, [menuAperto]);

  return (
    // SessioneProvider condivide "chi sono" con tutti i componenti qui dentro
    <SessioneProvider sessione={sessione}>
      {/* Link per saltare le parti ripetute: stanno tutti nello stesso punto, in alto a sinistra,
          e se ne vede uno per volta, quello che ha il focus (Tab) */}
      <a href="#contenuto" className={linkSalto}>
        Vai al contenuto
      </a>
      <a href="#menu-principale" onClick={vaiAlMenu} className={linkSalto}>
        Vai al menu
      </a>
      {/* La ricerca c'è solo da schermo medio in su */}
      <a href="#ricerca" onClick={vaiAllaRicerca} className={`${linkSalto} hidden md:inline-flex`}>
        Vai alla ricerca
      </a>
      <div className="flex min-h-screen flex-col">
        <BarraAdmin menuAperto={menuAperto} onApriMenu={() => setMenuAperto(!menuAperto)} />
        <div className="flex flex-1">
          <Sidebar aperta={menuAperto} onChiudi={() => setMenuAperto(false)} />
          <main id="contenuto" ref={contenutoRef} tabIndex={-1} className="min-w-0 flex-1 p-5 outline-none md:p-8">{children}</main>
        </div>
      </div>
    </SessioneProvider>
  );
}
