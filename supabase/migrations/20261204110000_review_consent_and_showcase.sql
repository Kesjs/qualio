-- Phase 2 & 3 : Note en colonne dédiée, accord de publication explicite et mise en avant sur le widget preuve sociale
ALTER TABLE public.feedback_items
  ADD COLUMN IF NOT EXISTS rating SMALLINT CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS public_consent BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS featured_at TIMESTAMPTZ;

-- Reprise des notes déjà stockées dans metadata->>'rating'
UPDATE public.feedback_items
SET rating = (metadata->>'rating')::smallint
WHERE rating IS NULL
  AND metadata ? 'rating'
  AND (metadata->>'rating') ~ '^[1-5]$';

CREATE INDEX IF NOT EXISTS feedback_items_featured_idx
  ON public.feedback_items (site_id, featured_at DESC)
  WHERE is_featured AND public_consent;

CREATE INDEX IF NOT EXISTS feedback_items_rating_idx
  ON public.feedback_items (site_id, rating)
  WHERE rating IS NOT NULL AND status <> 'archived';
