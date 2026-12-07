-- Walle · lead business type detail.
--
-- The contact form now offers more standard business types and, when the visitor picks
-- "Other", asks what kind of business it is. That short free text is stored here; it is
-- null for every other type. Written only by the server (secret key), like the rest of the
-- lead's contact data.
--
-- RLS and privileges are unchanged: staff read it through the existing leads SELECT policy,
-- and it stays immutable for `authenticated` (SA-007 grants UPDATE only on status and
-- assigned_to).

alter table public.leads
  add column business_type_detail text
    check (char_length(business_type_detail) <= 80);

comment on column public.leads.business_type_detail is
  'What the visitor typed when business_type is ''other'' (2-80 characters, control characters removed). Null for every other type.';
