import { z } from 'zod';
import { businessTypes, monthlyVolumes } from '@/lib/validation/lead';

// The stored option keys come from the lead form schema (one list for the form and the admin).
export { businessTypes, monthlyVolumes };

export const leadStatuses = ['new', 'contacted', 'qualified', 'won', 'lost', 'spam'] as const;
export const DIRECT_SOURCE = '(direct)';
export const LEADS_PAGE_SIZE = 25;
export const LEADS_EXPORT_LIMIT = 5000;

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Strips characters with meaning in PostgREST `or()` filters and LIKE patterns. */
export function sanitizeSearch(raw: string): string {
  return raw.replace(/[,()*%_\\"']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

/** URL filters of the leads table (shared by the page and the CSV export). Invalid values are dropped. */
export const leadFiltersSchema = z.object({
  q: z.string().max(200).transform(sanitizeSearch).optional().catch(undefined),
  from: isoDay.optional().catch(undefined),
  to: isoDay.optional().catch(undefined),
  status: z.enum(leadStatuses).optional().catch(undefined),
  type: z.enum(businessTypes).optional().catch(undefined),
  volume: z.enum(monthlyVolumes).optional().catch(undefined),
  source: z.string().trim().max(200).optional().catch(undefined),
  locale: z.enum(['en', 'es']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10_000).optional().catch(undefined),
});
export type LeadFilters = z.infer<typeof leadFiltersSchema>;

export function parseLeadFilters(params: Record<string, string | string[] | undefined> | URLSearchParams): LeadFilters {
  const get = (key: string) => {
    const value = params instanceof URLSearchParams ? params.get(key) : params[key];
    const single = Array.isArray(value) ? value[0] : value;
    return single === '' || single === null ? undefined : single;
  };
  return leadFiltersSchema.parse({
    q: get('q'),
    from: get('from'),
    to: get('to'),
    status: get('status'),
    type: get('type'),
    volume: get('volume'),
    source: get('source'),
    locale: get('locale'),
    page: get('page'),
  });
}

export function filtersToQuery(filters: LeadFilters, overrides: Partial<LeadFilters> = {}): string {
  const merged = { ...filters, ...overrides };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value !== undefined && value !== '' && !(key === 'page' && value === 1)) params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

/** Minimal builder surface so the same filters apply to list, count and export queries. */
interface FilterableQuery<Q> {
  gte(column: string, value: string): Q;
  lt(column: string, value: string): Q;
  eq(column: string, value: string): Q;
  is(column: string, value: null): Q;
  or(filters: string): Q;
}

export function applyLeadFilters<Q extends FilterableQuery<Q>>(query: Q, filters: LeadFilters): Q {
  let q = query;
  if (filters.from) q = q.gte('created_at', `${filters.from}T00:00:00Z`);
  if (filters.to) {
    const end = new Date(`${filters.to}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    q = q.lt('created_at', end.toISOString());
  }
  if (filters.status) q = q.eq('status', filters.status);
  if (filters.type) q = q.eq('business_type', filters.type);
  if (filters.volume) q = q.eq('monthly_volume', filters.volume);
  if (filters.locale) q = q.eq('locale', filters.locale);
  if (filters.source) q = filters.source === DIRECT_SOURCE ? q.is('utm_source', null) : q.eq('utm_source', filters.source);
  if (filters.q) {
    const term = `%${filters.q}%`;
    q = q.or(`name.ilike.${term},email.ilike.${term},company.ilike.${term}`);
  }
  return q;
}

export const leadStatusSchema = z.object({ id: z.uuid(), status: z.enum(leadStatuses), assignedTo: z.uuid().nullable() });
export const leadNoteSchema = z.object({ leadId: z.uuid(), body: z.string().trim().min(1).max(5000) });
export const leadIdSchema = z.object({ id: z.uuid() });
