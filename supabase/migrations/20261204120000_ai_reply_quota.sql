-- Phase 4 : Compteur mensuel de réponses IA par projet/utilisateur
ALTER TABLE public.feedback_ai_usage
  ADD COLUMN IF NOT EXISTS reply_count INTEGER NOT NULL DEFAULT 0;
