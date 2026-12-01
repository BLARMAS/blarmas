import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import PaginaProgetto from "../../../components/progetti/PaginaProgetto";
import { caricaAttivita, caricaProgetti, caricaSessione } from "../../../lib/db";
import { oggiIso } from "../../../lib/date";
import { creaClientServer } from "../../../lib/supabase/server";

// Il titolo della scheda (e quello annunciato dagli screen reader) è il nome del progetto
export async function generateMetadata({ params }: PageProps<"/progetti/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { data } = await (await creaClientServer()).from("progetti").select("nome").eq("id", id).maybeSingle();
  return { title: data?.nome ?? "Progetto" };
}

// Il titolo dipende da dati letti a ogni visita: questo componente lo dichiara a Next.js
async function Connessione() {
  await connection();
  return null;
}

// L'indirizzo (params) si legge dentro <Suspense>: mentre arriva si vede il segnaposto
export default function ProgettoPage({ params }: PageProps<"/progetti/[id]">) {
  return (
    <>
      <Suspense fallback={<p className="text-testo-sec">Caricamento…</p>}>
        <Contenuto params={params} />
      </Suspense>
      <Suspense>
        <Connessione />
      </Suspense>
    </>
  );
}

async function Contenuto({ params }: { params: PageProps<"/progetti/[id]">["params"] }) {
  const { id } = await params;
  const sessione = (await caricaSessione())!; // il layout ha già controllato che ci sia
  const oggi = oggiIso();
  const progetti = await caricaProgetti(sessione.organizzazioneId, oggi);
  const progetto = progetti.find((p) => p.id === id);
  const attivita = progetto ? await caricaAttivita(sessione, id) : [];

  return <PaginaProgetto progetto={progetto} attivita={attivita} oggi={oggi} />;
}
