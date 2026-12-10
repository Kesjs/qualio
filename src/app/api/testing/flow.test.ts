import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { FakeDb } from '@/lib/testing/fake-db.testutil'

const h = vi.hoisted(() => ({ notify: (..._args: unknown[]) => undefined as unknown, db: null as unknown, user: null as { id: string; email?: string } | null, admin: null as { id: string } | null, plan: 'free' as 'free' | 'pro' | 'agency' }))

vi.mock('@/lib/testing/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/testing/server')>()
  return { ...actual, requireUser: async () => h.user, db: () => h.db }
})
vi.mock('@/lib/billing/limits', () => ({ getUserPlan: async () => h.plan, isSiteWritable: async () => true, READ_ONLY_MESSAGE: 'Lecture seule' }))
vi.mock('@/lib/admin/auth', () => ({ requireAdminApi: async () => h.admin }))
vi.mock('@/lib/testing/notify', () => ({ queueNotification: (...args: unknown[]) => h.notify(...args) }))
vi.mock('@/lib/testing/narrative', () => ({ generateCampaignNarrative: async () => ({ summary: 'Synthèse IA', priorities: ['Corriger X'], source: 'ai' }) }))

import { GET as listCampaigns, POST as createCampaign } from './campaigns/route'
import { PATCH as patchCampaign } from './campaigns/[id]/route'
import { PATCH as patchApplication } from './campaigns/[id]/applications/[appId]/route'
import { PATCH as judge } from './reports/[reportId]/route'
import { POST as generate } from './campaigns/[id]/validation-report/route'
import { GET as leadsCsv } from './campaigns/[id]/leads/route'
import { GET as catalog } from './tester/campaigns/route'
import { GET as testerCampaign } from './tester/campaigns/[id]/route'
import { POST as apply } from './tester/campaigns/[id]/apply/route'
import { POST as start } from './tester/applications/[appId]/start/route'
import { POST as submitReport } from './tester/applications/[appId]/report/route'
import { PUT as saveProfile } from './tester/profile/route'
import { PATCH as adminCampaign } from '../admin/testing/campaigns/[id]/route'
import { GET as cron } from '../cron/test-reports/route'

const U = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`
const CREATOR = U(1), T1 = U(2), T2 = U(3), T3 = U(4), OUTSIDER = U(5), SITE = U(10)
const CAMPAIGN = U(20), TASK1 = U(21), TASK2 = U(22)
const TOKEN = 'a'.repeat(32)
const notifications: Array<Record<string, unknown>> = []

const req = (body?: unknown, method = 'POST') => new NextRequest('http://localhost/api', { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { 'content-type': 'application/json' } })
const ctx = <T extends Record<string, string>>(params: T) => ({ params: Promise.resolve(params) })
const as = (id: string | null) => { h.user = id ? { id } : null }
const old = (days: number) => new Date(Date.now() - days * 24 * 3600_000).toISOString()

function seed() {
  const db = new FakeDb()
  db.seed('sites', [{ id: SITE, user_id: CREATOR, name: 'FactureFlow', url: 'https://facture.flow' }])
  db.seed('campaigns', [{ id: CAMPAIGN, site_id: SITE, creator_id: CREATOR, name: 'FactureFlow bêta', saas_url: 'https://facture.flow', description: 'Facturation simple', category: 'finance', stage: 'beta', testers_wanted: 2, min_grade: 'explorer', visibility: 'public', status: 'active', published_at: old(3), perk_text: '3 mois offerts', perk_reveal: 'CODE-FONDATEUR-50', invite_token: TOKEN, demo_access: 'demo@flow.test / secret' }])
  db.seed('campaign_tasks', [{ id: TASK1, campaign_id: CAMPAIGN, position: 0, title: 'S’inscrire', instructions: 'Créez un compte' }, { id: TASK2, campaign_id: CAMPAIGN, position: 1, title: 'Générer une facture', instructions: 'Téléchargez le PDF' }])
  for (const [id, name] of [[T1, 'Awa'], [T2, 'Koffi'], [T3, 'Mina']] as const) {
    db.seed('tester_profiles', [{ user_id: id, display_name: name, interests: [], categories: [], digital_level: 'advanced', devices: ['iPhone'], browsers: ['Safari'], grade: 'explorer', reliability_points: 0, validated_reports: 0, flagged_reports: 0, specializations: [], suspended_at: null }])
  }
  db.emails[T1] = 'awa@example.com'
  h.db = db
  h.plan = 'free'
  h.admin = null
  return db
}

const goodReport = (overrides: Record<string, unknown> = {}) => ({
  browser: 'Safari', device: 'iPhone', overall_rating: 4, interest: 'free_trial', liked: 'Interface claire',
  tasks: [{ task_id: TASK1, result: 'success' }, { task_id: TASK2, result: 'impossible', issues: 'PDF vide', repro_steps: 'Cliquer sur Télécharger' }],
  ...overrides,
})

/** Candidature → acceptation → démarrage → rapport pour un testeur. Retourne l'id de candidature et de rapport. */
async function fullRun(db: FakeDb, tester: string) {
  as(tester)
  expect((await apply(req({ motivation: 'Je teste volontiers' }), ctx({ id: CAMPAIGN }))).status).toBe(201)
  const application = (db.tables.campaign_applications as any[]).find((a) => a.tester_id === tester)
  as(CREATOR)
  expect((await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: application.id }))).status).toBe(200)
  as(tester)
  expect((await start(req(), ctx({ appId: application.id }))).status).toBe(200)
  const res = await submitReport(req(goodReport()), ctx({ appId: application.id }))
  expect(res.status).toBe(201)
  return { appId: application.id as string, reportId: (await res.json()).reportId as string }
}

beforeEach(() => { as(null); seed(); notifications.length = 0; h.notify = (_db: unknown, payload: unknown) => { notifications.push(payload as Record<string, unknown>) } })

describe('authentication', () => {
  it('rejects anonymous callers on every sensitive route', async () => {
    const calls = [
      () => listCampaigns(), () => createCampaign(req({})), () => patchCampaign(req({ action: 'pause' }, 'PATCH'), ctx({ id: CAMPAIGN })),
      () => judge(req({ action: 'validate' }, 'PATCH'), ctx({ reportId: U(99) })), () => generate(req(), ctx({ id: CAMPAIGN })),
      () => catalog(new NextRequest('http://localhost/api')), () => apply(req({}), ctx({ id: CAMPAIGN })), () => saveProfile(req({}, 'PUT')),
    ]
    for (const call of calls) expect((await call()).status).toBe(401)
  })
})

describe('creator campaigns', () => {
  it('creates a draft campaign with its tasks for an owned project only', async () => {
    as(CREATOR)
    const body = { site_id: SITE, name: 'Nouvelle campagne', saas_url: 'mon-saas.com', description: 'Un super outil à tester', category: 'ia', stage: 'prototype', testers_wanted: 3, tasks: [{ title: 'Tâche un' }, { title: 'Tâche deux' }] }
    const res = await createCampaign(req(body))
    expect(res.status).toBe(201)
    const created = (h.db as FakeDb).tables.campaigns.find((c) => c.name === 'Nouvelle campagne')!
    expect(created).toMatchObject({ status: 'draft', creator_id: CREATOR, saas_url: 'https://mon-saas.com' })
    expect((h.db as FakeDb).tables.campaign_tasks.filter((t) => t.campaign_id === created.id)).toHaveLength(2)
    as(OUTSIDER)
    expect((await createCampaign(req(body))).status).toBe(404)
  })

  it('does not let another user read or change a campaign', async () => {
    as(OUTSIDER)
    expect((await patchCampaign(req({ action: 'pause' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(404)
    expect((await (await listCampaigns()).json()).campaigns).toHaveLength(0)
  })

  it('enforces plan limits when submitting for review', async () => {
    const db = h.db as FakeDb
    db.seed('campaigns', [{ id: U(30), site_id: SITE, creator_id: CREATOR, name: 'Brouillon', saas_url: 'https://x.test', description: 'Description assez longue', category: 'ia', stage: 'beta', testers_wanted: 4, min_grade: 'explorer', visibility: 'public', status: 'draft' }])
    db.seed('campaign_tasks', [{ id: U(31), campaign_id: U(30), position: 0, title: 'Une tâche' }])
    as(CREATOR)
    // Le plan gratuit n'a qu'un emplacement, déjà occupé par la campagne active.
    const blocked = await patchCampaign(req({ action: 'submit' }, 'PATCH'), ctx({ id: U(30) }))
    expect(blocked.status).toBe(402)
    expect((await blocked.json()).code).toBe('slots')
    h.plan = 'pro'
    expect((await patchCampaign(req({ action: 'submit' }, 'PATCH'), ctx({ id: U(30) }))).status).toBe(200)
    expect(db.tables.campaigns.find((c) => c.id === U(30))!.status).toBe('pending_review')
  })

  it('refuses invalid status transitions', async () => {
    as(CREATOR)
    expect((await patchCampaign(req({ action: 'resume' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(409)
    expect((await patchCampaign(req({ action: 'update', name: 'x' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(409)
    expect((await patchCampaign(req({ action: 'pause' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(200)
    expect((await patchCampaign(req({ action: 'complete' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(200)
    expect((await patchCampaign(req({ action: 'resume' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(409)
  })
})

describe('moderation', () => {
  it('lets only an admin approve or reject, and requires a reason to reject', async () => {
    const db = h.db as FakeDb
    db.tables.campaigns[0].status = 'pending_review'
    db.tables.campaigns[0].published_at = null
    h.admin = null
    expect((await adminCampaign(req({ action: 'approve' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(401)
    h.admin = { id: 'admin' }
    expect((await adminCampaign(req({ action: 'reject' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(400)
    expect((await adminCampaign(req({ action: 'approve' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(200)
    expect(db.tables.campaigns[0]).toMatchObject({ status: 'active' })
    expect(db.tables.campaigns[0].published_at).toBeTruthy()
    expect((await adminCampaign(req({ action: 'approve' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(409)
  })
})

describe('tester access', () => {
  it('requires a tester profile and validates it', async () => {
    as(OUTSIDER)
    expect((await catalog(new NextRequest('http://localhost/api'))).status).toBe(403)
    expect((await saveProfile(req({ display_name: 'A' }, 'PUT'))).status).toBe(400)
    const ok = await saveProfile(req({ display_name: 'Nouveau', categories: ['ia'], digital_level: 'beginner', devices: ['Android'], browsers: ['Chrome'], grade: 'elite', reliability_points: 999 }, 'PUT'))
    expect(ok.status).toBe(200)
    const created = (h.db as FakeDb).tables.tester_profiles.find((p) => p.user_id === OUTSIDER)!
    expect(created.display_name).toBe('Nouveau')
    expect(created.grade ?? 'explorer').toBe('explorer')
    expect(created.reliability_points ?? 0).toBe(0)
  })

  it('hides the SaaS url, demo access and instructions until accepted', async () => {
    as(T1)
    let detail = await (await testerCampaign(new NextRequest('http://localhost/api'), ctx({ id: CAMPAIGN }))).json()
    expect(detail.campaign.saas_url).toBeUndefined()
    expect(detail.campaign.demo_access).toBeUndefined()
    expect(detail.tasks.every((t: { instructions: string | null }) => t.instructions === null)).toBe(true)
    const list = await (await catalog(new NextRequest('http://localhost/api'))).json()
    expect(list.campaigns).toHaveLength(1)
    expect(list.campaigns[0].saas_url).toBeUndefined()
    await fullRun(h.db as FakeDb, T1)
    as(T1)
    detail = await (await testerCampaign(new NextRequest('http://localhost/api'), ctx({ id: CAMPAIGN }))).json()
    expect(detail.campaign.saas_url).toBe('https://facture.flow')
    expect(detail.unlocked).toBe(true)
  })

  it('applies the 24h priority window and grade requirements', async () => {
    const db = h.db as FakeDb
    db.tables.campaigns[0].published_at = new Date().toISOString()
    as(T1)
    expect((await (await catalog(new NextRequest('http://localhost/api'))).json()).campaigns).toHaveLength(0)
    expect((await apply(req({}), ctx({ id: CAMPAIGN }))).status).toBe(403)
    db.tables.tester_profiles.find((p) => p.user_id === T1)!.grade = 'confirmed'
    expect((await (await catalog(new NextRequest('http://localhost/api'))).json()).campaigns).toHaveLength(1)
    db.tables.campaigns[0].min_grade = 'specialist'
    expect((await apply(req({}), ctx({ id: CAMPAIGN }))).status).toBe(403)
  })

  it('blocks suspended testers, own campaigns and duplicate applications', async () => {
    const db = h.db as FakeDb
    as(T1)
    expect((await apply(req({}), ctx({ id: CAMPAIGN }))).status).toBe(201)
    expect((await apply(req({}), ctx({ id: CAMPAIGN }))).status).toBe(409)
    db.tables.tester_profiles.find((p) => p.user_id === T2)!.suspended_at = new Date().toISOString()
    as(T2)
    expect((await apply(req({}), ctx({ id: CAMPAIGN }))).status).toBe(403)
    db.seed('tester_profiles', [{ user_id: CREATOR, display_name: 'Créateur', grade: 'explorer', suspended_at: null }])
    as(CREATOR)
    expect((await apply(req({}), ctx({ id: CAMPAIGN }))).status).toBe(403)
  })
})

describe('applications and capacity', () => {
  it('lets only the owner accept, and stops at the number of testers wanted', async () => {
    const db = h.db as FakeDb
    for (const t of [T1, T2, T3]) { as(t); await apply(req({}), ctx({ id: CAMPAIGN })) }
    const apps = db.tables.campaign_applications
    as(OUTSIDER)
    expect((await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: apps[0].id }))).status).toBe(404)
    as(CREATOR)
    expect((await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: apps[0].id }))).status).toBe(200)
    expect((await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: apps[1].id }))).status).toBe(200)
    const full = await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: apps[2].id }))
    expect(full.status).toBe(409)
    expect((await patchApplication(req({ action: 'reject' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: apps[2].id }))).status).toBe(200)
    expect((await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: apps[0].id }))).status).toBe(409)
  })
})

describe('reports and grade progression', () => {
  it('requires the mission to be started and accepts exactly one report', async () => {
    const db = h.db as FakeDb
    as(T1); await apply(req({}), ctx({ id: CAMPAIGN }))
    const app = db.tables.campaign_applications[0]
    expect((await submitReport(req(goodReport()), ctx({ appId: app.id }))).status).toBe(409)
    as(CREATOR); await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: app.id }))
    as(T1)
    expect((await submitReport(req(goodReport()), ctx({ appId: app.id }))).status).toBe(409)
    await start(req(), ctx({ appId: app.id }))
    expect((await submitReport(req(goodReport({ tasks: [] })), ctx({ appId: app.id }))).status).toBe(400)
    expect((await submitReport(req(goodReport()), ctx({ appId: app.id }))).status).toBe(201)
    expect(db.tables.campaign_applications[0].status).toBe('submitted')
    expect(db.tables.test_reports[0]).toMatchObject({ contact_consent: true, validation_status: 'pending', interest: 'free_trial' })
    expect(db.tables.test_report_tasks).toHaveLength(2)
    expect((await submitReport(req(goodReport()), ctx({ appId: app.id }))).status).toBe(409)
  })

  it('does not let a tester submit on someone else’s mission', async () => {
    const db = h.db as FakeDb
    const { appId } = await fullRun(db, T1)
    as(T2)
    expect((await submitReport(req(goodReport()), ctx({ appId }))).status).toBe(404)
    expect((await start(req(), ctx({ appId }))).status).toBe(404)
  })

  it('validates a report, updates the application and recomputes the tester grade', async () => {
    const db = h.db as FakeDb
    const { reportId, appId } = await fullRun(db, T1)
    as(OUTSIDER)
    expect((await judge(req({ action: 'validate' }, 'PATCH'), ctx({ reportId }))).status).toBe(404)
    as(CREATOR)
    expect((await judge(req({ action: 'flag' }, 'PATCH'), ctx({ reportId }))).status).toBe(400)
    const res = await judge(req({ action: 'validate' }, 'PATCH'), ctx({ reportId }))
    expect(res.status).toBe(200)
    expect(db.tables.test_reports[0]).toMatchObject({ validation_status: 'validated', validated_by: 'creator' })
    expect(db.tables.campaign_applications.find((a) => a.id === appId)!.status).toBe('validated')
    expect(db.tables.tester_profiles.find((p) => p.user_id === T1)).toMatchObject({ validated_reports: 1, reliability_points: 10, grade: 'explorer' })
    expect((await judge(req({ action: 'flag', reason: 'trop tard' }, 'PATCH'), ctx({ reportId }))).status).toBe(409)
  })

  it('flags a report and penalises the tester; admin can rehabilitate it', async () => {
    const db = h.db as FakeDb
    const { reportId } = await fullRun(db, T1)
    as(CREATOR)
    expect((await judge(req({ action: 'flag', reason: 'Rapport bâclé' }, 'PATCH'), ctx({ reportId }))).status).toBe(200)
    expect(db.tables.tester_profiles.find((p) => p.user_id === T1)).toMatchObject({ flagged_reports: 1, validated_reports: 0 })
    expect(db.tables.test_reports[0].flag_reason).toBe('Rapport bâclé')
  })

  it('promotes a tester to confirmed after 3 validated reports in 2 categories', async () => {
    const db = h.db as FakeDb
    const mk = (n: number, category: string) => {
      const app = U(100 + n), report = U(200 + n), camp = U(300 + n)
      db.seed('campaigns', [{ id: camp, site_id: SITE, creator_id: CREATOR, name: `C${n}`, category, status: 'completed', visibility: 'public', min_grade: 'explorer', testers_wanted: 1, saas_url: 'https://x.test', description: 'Description assez longue' }])
      db.seed('campaign_applications', [{ id: app, campaign_id: camp, tester_id: T2, status: 'submitted' }])
      db.seed('test_reports', [{ id: report, application_id: app, campaign_id: camp, tester_id: T2, browser: 'Safari', device: 'iPhone', interest: 'no_contact', contact_consent: false, validation_status: 'pending' }])
      return report
    }
    const reports = [mk(1, 'ia'), mk(2, 'ia'), mk(3, 'finance')]
    as(CREATOR)
    for (const r of reports) expect((await judge(req({ action: 'validate' }, 'PATCH'), ctx({ reportId: r }))).status).toBe(200)
    expect(db.tables.tester_profiles.find((p) => p.user_id === T2)).toMatchObject({ grade: 'confirmed', validated_reports: 3, reliability_points: 30 })
  })
})

describe('validation report and leads', () => {
  it('builds the final report, creates recommendations idempotently and gates AI by plan', async () => {
    const db = h.db as FakeDb
    await fullRun(db, T1)
    as(CREATOR)
    h.plan = 'pro'
    const first = await generate(req(), ctx({ id: CAMPAIGN }))
    expect(first.status).toBe(200)
    const body = await first.json()
    expect(body.validation.reports_count).toBe(1)
    expect(body.validation.narrative.summary).toBe('Synthèse IA')
    expect(body.validation.summary.taskStats[1]).toMatchObject({ impossible: 1, successRate: 0, severity: 'high' })
    expect(db.tables.feedback_recommendations).toHaveLength(1)
    expect(db.tables.feedback_recommendations[0]).toMatchObject({ user_id: CREATOR, site_id: SITE, status: 'open', priority: 'high', theme: 'Test bêta' })
    await generate(req(), ctx({ id: CAMPAIGN }))
    expect(db.tables.feedback_recommendations).toHaveLength(1)
    expect(db.tables.campaign_validation_reports).toHaveLength(1)
    h.plan = 'free'
    const free = await (await generate(req(), ctx({ id: CAMPAIGN }))).json()
    expect(free.validation.narrative.source).toBe('fallback')
  })

  it('excludes flagged reports and refuses when none is usable', async () => {
    const db = h.db as FakeDb
    const { reportId } = await fullRun(db, T1)
    as(CREATOR)
    await judge(req({ action: 'flag', reason: 'Hors sujet' }, 'PATCH'), ctx({ reportId }))
    expect((await generate(req(), ctx({ id: CAMPAIGN }))).status).toBe(409)
  })

  it('exports consenting testers as CSV for paid plans only, escaping formulas', async () => {
    const db = h.db as FakeDb
    await fullRun(db, T1)
    db.tables.tester_profiles.find((p) => p.user_id === T1)!.display_name = '=HYPERLINK("x")'
    as(CREATOR)
    expect((await leadsCsv(new NextRequest('http://localhost/api'), ctx({ id: CAMPAIGN }))).status).toBe(402)
    h.plan = 'pro'
    const res = await leadsCsv(new NextRequest('http://localhost/api'), ctx({ id: CAMPAIGN }))
    expect(res.status).toBe(200)
    const csv = await res.text()
    expect(csv).toContain('awa@example.com')
    expect(csv).toContain('"\'=HYPERLINK(""x"")"')
    as(OUTSIDER)
    expect((await leadsCsv(new NextRequest('http://localhost/api'), ctx({ id: CAMPAIGN }))).status).toBe(404)
  })
})

describe('automatic validation cron', () => {
  const call = (secret?: string) => cron(new NextRequest('http://localhost/api/cron/test-reports', { headers: secret ? { authorization: `Bearer ${secret}` } : {} }))
  it('rejects calls without the cron secret', async () => {
    process.env.CRON_SECRET = 's3cret'
    expect((await call()).status).toBe(401)
    expect((await call('wrong')).status).toBe(401)
  })
  it('validates only reports pending for more than 7 days', async () => {
    process.env.CRON_SECRET = 's3cret'
    const db = h.db as FakeDb
    const { reportId } = await fullRun(db, T1)
    db.tables.test_reports.find((r) => r.id === reportId)!.created_at = old(2)
    expect((await (await call('s3cret')).json()).validated).toBe(0)
    db.tables.test_reports.find((r) => r.id === reportId)!.created_at = old(8)
    expect((await (await call('s3cret')).json()).validated).toBe(1)
    expect(db.tables.test_reports.find((r) => r.id === reportId)).toMatchObject({ validation_status: 'validated', validated_by: 'auto' })
    expect(db.tables.tester_profiles.find((p) => p.user_id === T1)!.validated_reports).toBe(1)
  })
})

describe('invitation link', () => {
  const detail = (id: string, invite?: string) => testerCampaign(new NextRequest(`http://localhost/api${invite ? `?invite=${invite}` : ''}`), ctx({ id }))

  it('lets an invited tester in despite grade, visibility and priority window, and accepts them at once', async () => {
    const db = h.db as FakeDb
    Object.assign(db.tables.campaigns[0], { visibility: 'private', min_grade: 'elite', published_at: new Date().toISOString() })
    as(T1)
    expect((await apply(req({}), ctx({ id: CAMPAIGN }))).status).toBe(403)
    expect((await detail(CAMPAIGN)).status).toBe(404)
    const view = await (await detail(CAMPAIGN, TOKEN)).json()
    expect(view.invited).toBe(true)
    expect(view.can_apply).toBe(true)
    expect(view.campaign.invite_token).toBeUndefined()
    const res = await apply(req({ invite: TOKEN }), ctx({ id: CAMPAIGN }))
    expect(res.status).toBe(201)
    expect((await res.json()).status).toBe('accepted')
    expect(db.tables.campaign_applications[0]).toMatchObject({ status: 'accepted', tester_id: T1 })
    expect(db.tables.campaign_applications[0].accepted_at).toBeTruthy()
  })

  it('ignores a wrong token and applies the normal rules', async () => {
    Object.assign((h.db as FakeDb).tables.campaigns[0], { min_grade: 'elite' })
    as(T1)
    expect((await apply(req({ invite: 'b'.repeat(32) }), ctx({ id: CAMPAIGN }))).status).toBe(403)
    expect((await detail(CAMPAIGN, 'b'.repeat(32))).status).toBe(200)
  })

  it('keeps the application pending when the invited tester arrives after the campaign is full', async () => {
    const db = h.db as FakeDb
    await fullRun(db, T1)
    as(CREATOR); await patchCampaign(req({ action: 'update' }, 'PATCH'), ctx({ id: CAMPAIGN }))
    db.tables.campaigns[0].testers_wanted = 1
    as(T2)
    const res = await apply(req({ invite: TOKEN }), ctx({ id: CAMPAIGN }))
    expect(res.status).toBe(201)
    expect((await res.json()).status).toBe('applied')
  })

  it('does not honour the invite for suspended testers, the creator, or inactive campaigns', async () => {
    const db = h.db as FakeDb
    db.tables.tester_profiles.find((p) => p.user_id === T2)!.suspended_at = new Date().toISOString()
    as(T2)
    expect((await apply(req({ invite: TOKEN }), ctx({ id: CAMPAIGN }))).status).toBe(403)
    db.seed('tester_profiles', [{ user_id: CREATOR, display_name: 'Créateur', grade: 'elite', suspended_at: null }])
    as(CREATOR)
    expect((await apply(req({ invite: TOKEN }), ctx({ id: CAMPAIGN }))).status).toBe(403)
    db.tables.campaigns[0].status = 'paused'
    as(T1)
    expect((await apply(req({ invite: TOKEN }), ctx({ id: CAMPAIGN }))).status).toBe(403)
  })

  it('regenerates the link for the owner only and invalidates the old one', async () => {
    const db = h.db as FakeDb
    as(OUTSIDER)
    expect((await patchCampaign(req({ action: 'regenerate_invite' }, 'PATCH'), ctx({ id: CAMPAIGN }))).status).toBe(404)
    as(CREATOR)
    const res = await patchCampaign(req({ action: 'regenerate_invite' }, 'PATCH'), ctx({ id: CAMPAIGN }))
    expect(res.status).toBe(200)
    const { invite_token } = await res.json()
    expect(invite_token).toMatch(/^[0-9a-f]{32}$/)
    expect(invite_token).not.toBe(TOKEN)
    expect(db.tables.campaigns[0].invite_token).toBe(invite_token)
    Object.assign(db.tables.campaigns[0], { min_grade: 'elite' })
    as(T1)
    expect((await apply(req({ invite: TOKEN }), ctx({ id: CAMPAIGN }))).status).toBe(403)
  })
})

describe('reward and secrets', () => {
  const detail = (id: string) => testerCampaign(new NextRequest('http://localhost/api'), ctx({ id }))
  it('never exposes the reward code, invite token or creator before validation', async () => {
    const db = h.db as FakeDb
    as(T1)
    let view = await (await detail(CAMPAIGN)).json()
    expect(JSON.stringify(view)).not.toContain('CODE-FONDATEUR-50')
    expect(JSON.stringify(view)).not.toContain(TOKEN)
    expect(JSON.stringify(view)).not.toContain(CREATOR)
    const list = await (await catalog(new NextRequest('http://localhost/api'))).json()
    expect(JSON.stringify(list)).not.toContain('CODE-FONDATEUR-50')
    expect(JSON.stringify(list)).not.toContain(TOKEN)
    const { reportId } = await fullRun(db, T1)
    as(T1)
    view = await (await detail(CAMPAIGN)).json()
    expect(view.campaign.perk_reveal).toBeUndefined()
    as(CREATOR)
    await judge(req({ action: 'validate' }, 'PATCH'), ctx({ reportId }))
    as(T1)
    view = await (await detail(CAMPAIGN)).json()
    expect(view.campaign.perk_reveal).toBe('CODE-FONDATEUR-50')
    as(T2)
    expect(JSON.stringify(await (await detail(CAMPAIGN)).json())).not.toContain('CODE-FONDATEUR-50')
  })
  it('does not reveal the reward after a flagged report', async () => {
    const db = h.db as FakeDb
    const { reportId } = await fullRun(db, T1)
    as(CREATOR)
    await judge(req({ action: 'flag', reason: 'Hors sujet' }, 'PATCH'), ctx({ reportId }))
    as(T1)
    expect(JSON.stringify(await (await detail(CAMPAIGN)).json())).not.toContain('CODE-FONDATEUR-50')
  })
})

describe('notifications', () => {
  it('notifies the tester on acceptance and the creator on a new report', async () => {
    const db = h.db as FakeDb
    await fullRun(db, T1)
    expect(notifications).toContainEqual(expect.objectContaining({ kind: 'application_accepted', userId: T1, campaignName: 'FactureFlow bêta' }))
    expect(notifications).toContainEqual(expect.objectContaining({ kind: 'report_received', userId: CREATOR, testerName: 'Awa' }))
  })
  it('sends the reward on validation and the reason on a flag', async () => {
    const db = h.db as FakeDb
    const first = await fullRun(db, T1)
    as(CREATOR)
    await judge(req({ action: 'validate' }, 'PATCH'), ctx({ reportId: first.reportId }))
    expect(notifications).toContainEqual(expect.objectContaining({ kind: 'report_validated', userId: T1, reward: 'CODE-FONDATEUR-50' }))
    const second = await fullRun(db, T2)
    as(CREATOR)
    await judge(req({ action: 'flag', reason: 'Rapport bâclé' }, 'PATCH'), ctx({ reportId: second.reportId }))
    expect(notifications).toContainEqual(expect.objectContaining({ kind: 'report_flagged', userId: T2, reason: 'Rapport bâclé' }))
  })
  it('notifies the creator when the admin moderates a campaign', async () => {
    const db = h.db as FakeDb
    db.tables.campaigns[0].status = 'pending_review'
    h.admin = { id: 'admin' }
    await adminCampaign(req({ action: 'reject', reason: 'Lien cassé' }, 'PATCH'), ctx({ id: CAMPAIGN }))
    expect(notifications).toContainEqual(expect.objectContaining({ kind: 'campaign_rejected', userId: CREATOR, reason: 'Lien cassé' }))
    db.tables.campaigns[0].status = 'pending_review'
    await adminCampaign(req({ action: 'approve' }, 'PATCH'), ctx({ id: CAMPAIGN }))
    expect(notifications).toContainEqual(expect.objectContaining({ kind: 'campaign_approved', userId: CREATOR }))
  })
  it('does not notify on refused actions', async () => {
    as(OUTSIDER)
    await patchApplication(req({ action: 'accept' }, 'PATCH'), ctx({ id: CAMPAIGN, appId: U(77) }))
    expect(notifications).toHaveLength(0)
  })
})
