"use client";

import { useEffect, type RefObject } from "react";

// Comportamento comune dei menu a tendina della barra in alto (Nuovo, Notifiche, Profilo):
// - Esc chiude e riporta il focus sul bottone che l'ha aperto
// - un clic fuori, o spostare il focus fuori dal menu con Tab, lo chiude
// - le frecce su/giù (e Home/Fine) passano da una voce all'altra
export function useMenuATendina(
  aperto: boolean,
  chiudi: () => void,
  riquadroRef: RefObject<HTMLElement | null>,
  bottoneRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const riquadro = riquadroRef.current;
    if (!aperto || !riquadro) return;

    const conEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Se c'è una finestra aperta sopra, Esc spetta a lei
      if (document.querySelector('[aria-modal="true"]')) return;
      chiudi();
      bottoneRef.current?.focus();
    };
    const conClic = (e: MouseEvent) => {
      if (!riquadro.contains(e.target as Node)) chiudi();
    };
    const conFocusFuori = (e: FocusEvent) => {
      // relatedTarget è dove va il focus; se è fuori dal menu, il menu si chiude
      const dove = e.relatedTarget as Node | null;
      if (dove && !riquadro.contains(dove)) chiudi();
    };
    const conFrecce = (e: KeyboardEvent) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      const voci = Array.from(riquadro.querySelectorAll<HTMLElement>("ul a[href], ul button"));
      if (voci.length === 0) return;
      e.preventDefault();
      const i = voci.indexOf(document.activeElement as HTMLElement);
      let prossima = 0;
      if (e.key === "ArrowDown") prossima = i + 1 >= voci.length ? 0 : i + 1;
      if (e.key === "ArrowUp") prossima = i <= 0 ? voci.length - 1 : i - 1;
      if (e.key === "End") prossima = voci.length - 1;
      voci[prossima].focus();
    };

    window.addEventListener("keydown", conEsc);
    document.addEventListener("mousedown", conClic);
    riquadro.addEventListener("focusout", conFocusFuori);
    riquadro.addEventListener("keydown", conFrecce);
    return () => {
      window.removeEventListener("keydown", conEsc);
      document.removeEventListener("mousedown", conClic);
      riquadro.removeEventListener("focusout", conFocusFuori);
      riquadro.removeEventListener("keydown", conFrecce);
    };
  }, [aperto, chiudi, riquadroRef, bottoneRef]);
}
