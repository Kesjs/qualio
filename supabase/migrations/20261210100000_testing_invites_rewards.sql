-- Lien d'invitation par campagne, récompense révélée à la validation, et durcissement de la lecture.

-- 1. Lien d'invitation : le créateur amène ses propres testeurs sans attendre le pool de la plateforme.
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS invite_token TEXT NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '');
CREATE UNIQUE INDEX IF NOT EXISTS campaigns_invite_token_idx ON public.campaigns (invite_token);

-- 2. Code ou lien de récompense : visible du testeur uniquement une fois son rapport validé (servi par l'API).
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS perk_reveal TEXT CHECK (perk_reveal IS NULL OR char_length(perk_reveal) <= 300);

-- 3. Les testeurs ne lisent plus les campagnes directement : l'adresse du SaaS, l'accès de démonstration,
--    le lien d'invitation et la récompense ne doivent sortir que par l'API, après les contrôles d'accès.
DROP POLICY IF EXISTS "Testers read visible campaigns" ON public.campaigns;
