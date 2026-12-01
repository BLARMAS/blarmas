import type { Metadata } from "next";
import PaginaProgetti from "../../components/progetti/PaginaProgetti";
import { caricaProgetti, caricaSessione } from "../../lib/db";
import { oggiIso } from "../../lib/date";

export const metadata: Metadata = { title: "Progetti" };

export default async function ProgettiPage() {
  const sessione = (await caricaSessione())!; // il layout ha già controllato che ci sia
  const progetti = await caricaProgetti(sessione.organizzazioneId, oggiIso());

  return <PaginaProgetti progetti={progetti} />;
}
