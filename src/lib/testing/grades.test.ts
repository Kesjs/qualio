import { describe, expect, it } from 'vitest'
import { canApplyToCampaign, computeTesterProgress, isCampaignVisibleToGrade, isGradeAtLeast, nextGradeGoal, type ReportOutcome } from './grades'

const v = (category: string, n = 1): ReportOutcome[] => Array.from({ length: n }, () => ({ category, status: 'validated' as const }))
const f = (n = 1): ReportOutcome[] => Array.from({ length: n }, () => ({ category: 'ia', status: 'flagged' as const }))

describe('grades engine', () => {
  it('starts as explorer with no report', () => {
    const p = computeTesterProgress([])
    expect(p).toMatchObject({ grade: 'explorer', validated: 0, points: 0, reliability: 1, categoriesTested: 0 })
  })
  it('needs 3 validated reports on 2 different categories to become confirmed', () => {
    expect(computeTesterProgress([...v('ia', 3)]).grade).toBe('explorer')
    expect(computeTesterProgress([...v('ia', 2), ...v('finance')]).grade).toBe('confirmed')
    expect(computeTesterProgress([...v('ia'), ...v('finance')]).grade).toBe('explorer')
  })
  it('becomes specialist with 10 validated, 80% reliability and 3 in one category', () => {
    const p = computeTesterProgress([...v('ia', 6), ...v('finance', 4)])
    expect(p.grade).toBe('specialist')
    expect(p.specializations).toEqual(['finance', 'ia'])
  })
  it('does not reach specialist when reliability is too low', () => {
    const p = computeTesterProgress([...v('ia', 6), ...v('finance', 4), ...f(4)])
    expect(p.reliability).toBeLessThan(0.8)
    expect(p.grade).toBe('confirmed')
  })
  it('does not reach specialist without depth in a category', () => {
    const cats = ['ia', 'finance', 'ecommerce', 'productivite', 'education']
    const outcomes = cats.flatMap((c) => v(c, 2))
    expect(computeTesterProgress(outcomes).grade).toBe('confirmed')
  })
  it('reaches elite with 25 validated, 90% reliability and at most 2 flagged', () => {
    const base = [...v('ia', 15), ...v('finance', 10)]
    expect(computeTesterProgress(base).grade).toBe('elite')
    expect(computeTesterProgress([...base, ...f(2)]).grade).toBe('elite')
    expect(computeTesterProgress([...base, ...f(3)]).grade).toBe('specialist')
  })
  it('computes points and never goes negative', () => {
    expect(computeTesterProgress([...v('ia', 2), ...f(1)]).points).toBe(15)
    expect(computeTesterProgress(f(3)).points).toBe(0)
  })
  it('counts unknown categories under autre', () => {
    expect(computeTesterProgress([{ category: 'weird', status: 'validated' }]).categoryCounts).toEqual({ autre: 1 })
  })
  it('explains the next goal', () => {
    const goal = nextGradeGoal(computeTesterProgress(v('ia')))
    expect(goal?.next).toBe('confirmed')
    expect(goal?.remaining.length).toBe(2)
    expect(nextGradeGoal(computeTesterProgress([...v('ia', 15), ...v('finance', 10)]))).toBeNull()
  })
  it('orders grades', () => {
    expect(isGradeAtLeast('elite', 'confirmed')).toBe(true)
    expect(isGradeAtLeast('explorer', 'confirmed')).toBe(false)
  })
})

describe('campaign visibility and access', () => {
  const now = Date.parse('2026-12-10T12:00:00Z')
  const fresh = { status: 'active', visibility: 'public', min_grade: 'explorer', published_at: '2026-12-10T06:00:00Z' }
  const old = { ...fresh, published_at: '2026-12-08T06:00:00Z' }
  it('hides new public campaigns from explorers during the 24h priority window', () => {
    expect(isCampaignVisibleToGrade(fresh, 'explorer', now)).toBe(false)
    expect(isCampaignVisibleToGrade(fresh, 'confirmed', now)).toBe(true)
    expect(isCampaignVisibleToGrade(old, 'explorer', now)).toBe(true)
  })
  it('keeps private betas for specialists and above', () => {
    const priv = { ...old, visibility: 'private' }
    expect(isCampaignVisibleToGrade(priv, 'confirmed', now)).toBe(false)
    expect(isCampaignVisibleToGrade(priv, 'specialist', now)).toBe(true)
  })
  it('only shows active campaigns', () => {
    expect(isCampaignVisibleToGrade({ ...old, status: 'paused' }, 'elite', now)).toBe(false)
  })
  it('enforces minimum grade and suspension on application', () => {
    expect(canApplyToCampaign({ ...old, min_grade: 'specialist' }, 'confirmed', false, now)).toMatchObject({ ok: false })
    expect(canApplyToCampaign({ ...old, min_grade: 'confirmed' }, 'confirmed', false, now)).toEqual({ ok: true })
    expect(canApplyToCampaign(old, 'elite', true, now)).toMatchObject({ ok: false })
    expect(canApplyToCampaign(fresh, 'explorer', false, now)).toMatchObject({ ok: false })
  })
})
