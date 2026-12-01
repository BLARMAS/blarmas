import type { Metadata } from "next";
import { Suspense } from "react";
import PaginaProgetti from "../../components/progetti/PaginaProgetti";
import { caricaProgetti, caricaSessione } from "../../lib/db";
import { oggiIso } from "../../lib/date";

export const metadata: Metadata = { title: "Progetti" };

export default async function ProgettiPage() {
  const sessione = (await caricaSessione())!; // il layout ha già controllato che ci sia
  const oggi = oggiIso();
  const progetti = await caricaProgetti(sessione.organizzazioneId, oggi);

  // Suspense: la pagina legge il filtro dall'indirizzo (useSearchParams)
  return (
    <Suspense fallback={<p className="text-testo-sec">Caricamento…</p>}>
      <PaginaProgetti progetti={progetti} oggi={oggi} />
    </Suspense>
  );
}
