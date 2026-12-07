-- Walle · the business type detail belongs only to "other".
--
-- The server writes `business_type_detail` only when the visitor picks "other" (D-197); the
-- database enforces the same rule so no other path can attach a free-text detail to a
-- standard type.

alter table public.leads
  add constraint leads_business_type_detail_only_other
    check (business_type_detail is null or business_type = 'other');
