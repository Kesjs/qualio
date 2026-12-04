-- Phase 1b : Slug lisible et unique pour les liens de collecte (/avis/<slug>)
ALTER TABLE public.collection_sources
  ADD COLUMN IF NOT EXISTS link_slug TEXT;

ALTER TABLE public.collection_sources
  DROP CONSTRAINT IF EXISTS collection_sources_link_slug_format_check;

ALTER TABLE public.collection_sources
  ADD CONSTRAINT collection_sources_link_slug_format_check CHECK (
    link_slug IS NULL OR (
      char_length(link_slug) BETWEEN 3 AND 60 AND
      link_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    )
  );

CREATE UNIQUE INDEX IF NOT EXISTS collection_sources_link_slug_unique_idx
  ON public.collection_sources (lower(link_slug))
  WHERE link_slug IS NOT NULL;
