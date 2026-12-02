-- Sotto-attività: un'attività può avere altre attività "figlie", con gli stessi campi.
-- Non serve una tabella nuova: una sotto-attività è una riga di "attivita" che indica la sua madre
-- in "attivita_padre_id". Le regole di sicurezza (RLS) sono quindi le stesse delle attività.
-- La colonna è facoltativa: il codice che non la conosce continua a funzionare.

-- ---------- 1. La colonna e il collegamento alla madre ----------
-- Per collegare madre e figlia nella STESSA organizzazione serve una coppia unica (id, organizzazione)
alter table public.attivita
  add constraint attivita_id_organizzazione_unica unique (id, organizzazione_id);

alter table public.attivita add column attivita_padre_id uuid;

-- Eliminando la madre si eliminano anche le sue sotto-attività
alter table public.attivita
  add constraint attivita_padre_fk foreign key (attivita_padre_id, organizzazione_id)
  references public.attivita (id, organizzazione_id) on delete cascade;

alter table public.attivita
  add constraint attivita_non_madre_di_se_stessa check (attivita_padre_id is null or attivita_padre_id <> id);

create index attivita_padre_idx on public.attivita (attivita_padre_id);

-- ---------- 2. Regole: un solo livello e stesso progetto della madre ----------
create function private.controlla_sotto_attivita() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  madre record;
begin
  if new.attivita_padre_id is not null then
    select progetto_id, attivita_padre_id into madre from public.attivita where id = new.attivita_padre_id;
    if madre.attivita_padre_id is not null then
      raise exception 'Una sotto-attività non può avere altre sotto-attività';
    end if;
    if madre.progetto_id <> new.progetto_id then
      raise exception 'Una sotto-attività deve stare nello stesso progetto della sua attività madre';
    end if;
    -- un'attività che ha già sotto-attività non può diventare a sua volta una sotto-attività
    if exists (select 1 from public.attivita where attivita_padre_id = new.id) then
      raise exception 'Questa attività ha già delle sotto-attività: non può diventare una sotto-attività';
    end if;
  end if;
  return new;
end;
$$;

create trigger attivita_controlla_sotto_attivita
  before insert or update of attivita_padre_id, progetto_id on public.attivita
  for each row execute function private.controlla_sotto_attivita();

-- Se una madre cambia progetto, lo cambiano anche le sue sotto-attività
create function private.sposta_sotto_attivita() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.attivita set progetto_id = new.progetto_id where attivita_padre_id = new.id;
  return new;
end;
$$;

create trigger attivita_sposta_sotto_attivita
  after update of progetto_id on public.attivita
  for each row when (old.progetto_id is distinct from new.progetto_id)
  execute function private.sposta_sotto_attivita();

-- ---------- Per annullare tutto (NON eseguire, serve solo se vuoi tornare indietro) ----------
-- Le attività esistenti non vengono toccate: si tolgono solo le regole e la colonna nuova.
--
-- drop trigger if exists attivita_sposta_sotto_attivita on public.attivita;
-- drop trigger if exists attivita_controlla_sotto_attivita on public.attivita;
-- drop function if exists private.sposta_sotto_attivita();
-- drop function if exists private.controlla_sotto_attivita();
-- alter table public.attivita drop column if exists attivita_padre_id; -- toglie anche il collegamento e l'indice
-- alter table public.attivita drop constraint if exists attivita_id_organizzazione_unica;
