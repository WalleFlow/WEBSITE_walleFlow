-- Walle · sixth legal document: Refund Policy (`refunds`).
--
-- The only place in the schema that lists the legal document keys is the inline check
-- constraint on `legal_documents.doc_key` (core schema). `seo_pages.route_key` is free text
-- and `publish_legal_document` does not validate the key, so nothing else changes.
-- No row is inserted here: the first version is created by `npm run db:seed` or by
-- publishing from Admin → Legales (the editor opens with the default text).

alter table public.legal_documents
  drop constraint if exists legal_documents_doc_key_check;

alter table public.legal_documents
  add constraint legal_documents_doc_key_check
    check (doc_key in ('terms', 'privacy', 'cookies', 'acceptable-use', 'disclosures', 'refunds'));
