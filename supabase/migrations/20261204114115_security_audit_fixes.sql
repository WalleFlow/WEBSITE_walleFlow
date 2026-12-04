-- Walle · security audit fixes SA-006, SA-007 and SA-009.
--
-- SA-006: lead notes are an append-only history. Nobody edits a note through the
--         Data API (the UPDATE policy and privilege go away); DELETE stays admin-only.
-- SA-007: staff may change only the workflow columns of a lead (status, assigned_to).
--         Contact data, consents, ip_hash and attribution are immutable for the
--         `authenticated` role. updated_at is set by the BEFORE UPDATE trigger, which
--         is not subject to column privileges. The server (service_role) is unaffected.
-- SA-009: atomic rate limiting. One call locks every key (transaction-scoped advisory
--         locks, in a fixed order), counts the hits inside each window and, only when
--         every rule passes, records one hit per key. Blocked attempts are not recorded
--         (D-041 semantics). Callable only by service_role through a thin public
--         wrapper (PostgREST does not expose `private`).

-- SA-006 ----------------------------------------------------------------------------
drop policy if exists lead_notes_update on public.lead_notes;
revoke update on public.lead_notes from authenticated;

-- SA-007 ----------------------------------------------------------------------------
revoke update on public.leads from authenticated;
grant update (status, assigned_to) on public.leads to authenticated;

-- SA-009 ----------------------------------------------------------------------------
-- Returns -1 when the caller is within every limit (and the hits were recorded),
-- otherwise the 0-based index of the first rule that blocks (nothing is recorded).
create or replace function private.consume_rate_limit(
  p_keys text[],
  p_window_seconds integer[],
  p_limits integer[]
)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n integer := coalesce(array_length(p_keys, 1), 0);
  lock_key text;
  hits integer;
begin
  if n < 1 or n > 5
     or coalesce(array_length(p_window_seconds, 1), 0) <> n
     or coalesce(array_length(p_limits, 1), 0) <> n then
    raise exception 'consume_rate_limit: invalid arguments' using errcode = '22023';
  end if;
  for i in 1..n loop
    if p_keys[i] is null or char_length(p_keys[i]) not between 1 and 200
       or p_window_seconds[i] is null or p_window_seconds[i] not between 1 and 2678400
       or p_limits[i] is null or p_limits[i] not between 1 and 100000 then
      raise exception 'consume_rate_limit: invalid rule' using errcode = '22023';
    end if;
  end loop;

  -- Same order for every caller: no deadlocks between concurrent requests.
  for lock_key in select distinct k from unnest(p_keys) as t(k) order by k loop
    perform pg_advisory_xact_lock(hashtextextended(lock_key, 0));
  end loop;

  for i in 1..n loop
    select count(*) into hits
    from public.rate_limit_hits h
    where h.key = p_keys[i]
      and h.created_at >= now() - make_interval(secs => p_window_seconds[i]);
    if hits >= p_limits[i] then
      return i - 1;
    end if;
  end loop;

  insert into public.rate_limit_hits (key, created_at)
  select k, now() from unnest(p_keys) as t(k);
  return -1;
end;
$$;

revoke execute on function private.consume_rate_limit(text[], integer[], integer[]) from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.consume_rate_limit(text[], integer[], integer[]) to service_role;

create or replace function public.consume_rate_limit(
  p_keys text[],
  p_window_seconds integer[],
  p_limits integer[]
)
returns integer
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.consume_rate_limit(p_keys, p_window_seconds, p_limits);
$$;

revoke execute on function public.consume_rate_limit(text[], integer[], integer[]) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text[], integer[], integer[]) to service_role;
