-- Plateforme de test (fusion Qualio) : profils testeurs, campagnes, candidatures, rapports structurés.
-- Les écritures passent par les routes API (client service) après contrôle d'appartenance ;
-- les politiques RLS ci-dessous protègent la lecture directe côté client (défense en profondeur).

-- 1. Profils testeurs ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tester_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 60),
  interests TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  categories TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  digital_level TEXT NOT NULL DEFAULT 'intermediate' CHECK (digital_level IN ('beginner', 'intermediate', 'advanced')),
  devices TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  browsers TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  country TEXT CHECK (country IS NULL OR char_length(country) <= 60),
  grade TEXT NOT NULL DEFAULT 'explorer' CHECK (grade IN ('explorer', 'confirmed', 'specialist', 'elite')),
  reliability_points INTEGER NOT NULL DEFAULT 0 CHECK (reliability_points >= 0),
  validated_reports INTEGER NOT NULL DEFAULT 0 CHECK (validated_reports >= 0),
  flagged_reports INTEGER NOT NULL DEFAULT 0 CHECK (flagged_reports >= 0),
  specializations TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  public_profile BOOLEAN NOT NULL DEFAULT FALSE,
  suspended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Campagnes ---------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 3 AND 120),
  saas_url TEXT NOT NULL CHECK (char_length(saas_url) BETWEEN 8 AND 500),
  description TEXT NOT NULL CHECK (char_length(btrim(description)) BETWEEN 10 AND 2000),
  category TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'beta' CHECK (stage IN ('prototype', 'beta', 'ready')),
  testers_wanted INTEGER NOT NULL DEFAULT 5 CHECK (testers_wanted BETWEEN 1 AND 500),
  min_grade TEXT NOT NULL DEFAULT 'explorer' CHECK (min_grade IN ('explorer', 'confirmed', 'specialist', 'elite')),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  target_profile TEXT CHECK (target_profile IS NULL OR char_length(target_profile) <= 500),
  perk_text TEXT CHECK (perk_text IS NULL OR char_length(perk_text) <= 300),
  demo_access TEXT CHECK (demo_access IS NULL OR char_length(demo_access) <= 500),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_review', 'active', 'paused', 'completed', 'rejected')),
  rejection_reason TEXT CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 500),
  published_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS campaigns_creator_idx ON public.campaigns (creator_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS campaigns_catalog_idx ON public.campaigns (status, published_at DESC);

CREATE TABLE IF NOT EXISTS public.campaign_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0),
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 140),
  instructions TEXT CHECK (instructions IS NULL OR char_length(instructions) <= 1000),
  UNIQUE (campaign_id, position)
);

-- 3. Candidatures ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  tester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'accepted', 'rejected', 'in_progress', 'submitted', 'validated', 'flagged')),
  motivation TEXT CHECK (motivation IS NULL OR char_length(motivation) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (campaign_id, tester_id)
);
CREATE INDEX IF NOT EXISTS campaign_applications_tester_idx ON public.campaign_applications (tester_id, status);
CREATE INDEX IF NOT EXISTS campaign_applications_campaign_idx ON public.campaign_applications (campaign_id, status);

-- 4. Rapports structurés -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.test_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL UNIQUE REFERENCES public.campaign_applications(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  tester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  browser TEXT NOT NULL CHECK (char_length(btrim(browser)) BETWEEN 2 AND 80),
  device TEXT NOT NULL CHECK (char_length(btrim(device)) BETWEEN 2 AND 80),
  overall_rating INTEGER CHECK (overall_rating IS NULL OR overall_rating BETWEEN 1 AND 5),
  liked TEXT CHECK (liked IS NULL OR char_length(liked) <= 1000),
  general_impression TEXT CHECK (general_impression IS NULL OR char_length(general_impression) <= 2000),
  interest TEXT NOT NULL DEFAULT 'no_contact' CHECK (interest IN ('continue', 'free_trial', 'demo', 'info', 'no_contact')),
  contact_consent BOOLEAN NOT NULL DEFAULT FALSE,
  validation_status TEXT NOT NULL DEFAULT 'pending' CHECK (validation_status IN ('pending', 'validated', 'flagged')),
  validated_at TIMESTAMPTZ,
  validated_by TEXT CHECK (validated_by IS NULL OR validated_by IN ('creator', 'auto', 'admin')),
  flag_reason TEXT CHECK (flag_reason IS NULL OR char_length(flag_reason) <= 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Un testeur n'accepte d'être recontacté que s'il a choisi une option de contact.
  CONSTRAINT test_reports_consent_matches_interest CHECK (contact_consent = (interest <> 'no_contact'))
);
CREATE INDEX IF NOT EXISTS test_reports_campaign_idx ON public.test_reports (campaign_id, validation_status);
CREATE INDEX IF NOT EXISTS test_reports_tester_idx ON public.test_reports (tester_id, validation_status);
CREATE INDEX IF NOT EXISTS test_reports_pending_idx ON public.test_reports (created_at) WHERE validation_status = 'pending';

CREATE TABLE IF NOT EXISTS public.test_report_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.test_reports(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.campaign_tasks(id) ON DELETE CASCADE,
  result TEXT NOT NULL CHECK (result IN ('success', 'difficult', 'impossible')),
  difficulty INTEGER CHECK (difficulty IS NULL OR difficulty BETWEEN 1 AND 5),
  issues TEXT CHECK (issues IS NULL OR char_length(issues) <= 2000),
  repro_steps TEXT CHECK (repro_steps IS NULL OR char_length(repro_steps) <= 2000),
  expected TEXT CHECK (expected IS NULL OR char_length(expected) <= 1000),
  actual TEXT CHECK (actual IS NULL OR char_length(actual) <= 1000),
  suggestion TEXT CHECK (suggestion IS NULL OR char_length(suggestion) <= 1000),
  attachment_url TEXT CHECK (attachment_url IS NULL OR char_length(attachment_url) <= 500),
  UNIQUE (report_id, task_id)
);

-- 5. Rapport final de validation ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaign_validation_reports (
  campaign_id UUID PRIMARY KEY REFERENCES public.campaigns(id) ON DELETE CASCADE,
  summary JSONB NOT NULL,
  narrative JSONB,
  reports_count INTEGER NOT NULL DEFAULT 0,
  recommendations_created INTEGER NOT NULL DEFAULT 0,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. RLS ---------------------------------------------------------------------------------------
ALTER TABLE public.tester_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_report_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_validation_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Testers read own profile" ON public.tester_profiles;
CREATE POLICY "Testers read own profile" ON public.tester_profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Creators read own campaigns" ON public.campaigns;
CREATE POLICY "Creators read own campaigns" ON public.campaigns FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = creator_id);

DROP POLICY IF EXISTS "Testers read visible campaigns" ON public.campaigns;
CREATE POLICY "Testers read visible campaigns" ON public.campaigns FOR SELECT TO authenticated
  USING (
    status = 'active' AND (
      visibility = 'public'
      OR EXISTS (SELECT 1 FROM public.campaign_applications a WHERE a.campaign_id = campaigns.id AND a.tester_id = (SELECT auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Read tasks of readable campaigns" ON public.campaign_tasks;
CREATE POLICY "Read tasks of readable campaigns" ON public.campaign_tasks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_tasks.campaign_id));

DROP POLICY IF EXISTS "Testers read own applications" ON public.campaign_applications;
CREATE POLICY "Testers read own applications" ON public.campaign_applications FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = tester_id);

DROP POLICY IF EXISTS "Creators read applications of own campaigns" ON public.campaign_applications;
CREATE POLICY "Creators read applications of own campaigns" ON public.campaign_applications FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_applications.campaign_id AND c.creator_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Testers read own reports" ON public.test_reports;
CREATE POLICY "Testers read own reports" ON public.test_reports FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = tester_id);

DROP POLICY IF EXISTS "Creators read reports of own campaigns" ON public.test_reports;
CREATE POLICY "Creators read reports of own campaigns" ON public.test_reports FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = test_reports.campaign_id AND c.creator_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Read report tasks of readable reports" ON public.test_report_tasks;
CREATE POLICY "Read report tasks of readable reports" ON public.test_report_tasks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.test_reports r WHERE r.id = test_report_tasks.report_id));

DROP POLICY IF EXISTS "Creators read own validation reports" ON public.campaign_validation_reports;
CREATE POLICY "Creators read own validation reports" ON public.campaign_validation_reports FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id = campaign_validation_reports.campaign_id AND c.creator_id = (SELECT auth.uid())));

-- Lecture seule exposée à l'API Data ; toutes les écritures passent par les routes serveur.
GRANT SELECT ON public.tester_profiles, public.campaigns, public.campaign_tasks, public.campaign_applications,
  public.test_reports, public.test_report_tasks, public.campaign_validation_reports TO authenticated;
