"use client";

import { useEffect, type RefObject } from "react";

// Elementi che si raggiungono con Tab
const FOCALIZZABILI =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Tiene il focus dentro una finestra: con Tab dall'ultimo elemento si torna al primo, e con Maiusc+Tab il contrario.
// Così chi usa la tastiera non finisce per sbaglio sulla pagina che sta sotto.
export function useBloccoFocus(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const contenitore = ref.current;
    if (!contenitore) return;

    const conTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const elementi = Array.from(contenitore.querySelectorAll<HTMLElement>(FOCALIZZABILI)).filter(
        (el) => el.offsetParent !== null, // esclude gli elementi nascosti
      );
      if (elementi.length === 0) {
        e.preventDefault();
        return;
      }
      const primo = elementi[0];
      const ultimo = elementi[elementi.length - 1];
      const attivo = document.activeElement;
      if (e.shiftKey && (attivo === primo || !contenitore.contains(attivo))) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (attivo === ultimo || !contenitore.contains(attivo))) {
        e.preventDefault();
        primo.focus();
      }
    };

    contenitore.addEventListener("keydown", conTab);
    return () => contenitore.removeEventListener("keydown", conTab);
  }, [ref]);
}
