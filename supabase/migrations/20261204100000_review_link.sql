-- Phase 1 : Lien de collecte public + QR code + lien externe optionnel sur collection_sources
ALTER TABLE public.collection_sources
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS external_review_url TEXT,
  ADD COLUMN IF NOT EXISTS link_enabled BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE public.collection_sources
  DROP CONSTRAINT IF EXISTS collection_sources_link_copy_check;

ALTER TABLE public.collection_sources
  ADD CONSTRAINT collection_sources_link_copy_check CHECK (
    (display_name IS NULL OR char_length(btrim(display_name)) BETWEEN 1 AND 120) AND
    (external_review_url IS NULL OR char_length(btrim(external_review_url)) BETWEEN 8 AND 500)
  );
