import { describe, expect, it } from 'vitest'
import { buildFallbackNarrative, buildRecommendationDrafts, buildValidationSummary, type ReportForSummary } from './validation-report'

const tasks = [{ id: 'aaaaaaaa-1', title: 'S’inscrire' }, { id: 'bbbbbbbb-2', title: 'Générer une facture' }]
const report = (i: number, r1: 'success' | 'difficult' | 'impossible', r2: 'success' | 'difficult' | 'impossible'): ReportForSummary => ({
  id: `r${i}`, overall_rating: 4, liked: i === 1 ? 'Interface claire' : null, general_impression: null, interest: i % 2 ? 'demo' : 'no_contact',
  tasks: [
    { task_id: 'aaaaaaaa-1', result: r1, difficulty: 1, issues: null, repro_steps: null, expected: null, actual: null, suggestion: null },
    { task_id: 'bbbbbbbb-2', result: r2, difficulty: 4, issues: r2 === 'success' ? null : 'PDF vide', repro_steps: r2 === 'success' ? null : 'Cliquer sur Télécharger', expected: null, actual: null, suggestion: r2 === 'success' ? null : 'Ajouter un aperçu' },
  ],
})

describe('validation summary', () => {
  const reports = [report(1, 'success', 'impossible'), report(2, 'success', 'impossible'), report(3, 'success', 'difficult'), report(4, 'success', 'success')]
  const summary = buildValidationSummary(tasks, reports)
  it('computes success rates per task and overall', () => {
    expect(summary.reportsCount).toBe(4)
    expect(summary.taskStats[0]).toMatchObject({ success: 4, successRate: 100, severity: null })
    expect(summary.taskStats[1]).toMatchObject({ impossible: 2, difficult: 1, success: 1, successRate: 38, severity: 'high' })
    expect(summary.overallSuccessRate).toBe(69)
    expect(summary.avgRating).toBe(4)
    expect(summary.lowSample).toBe(true)
  })
  it('collects issues, liked and consent counts', () => {
    expect(summary.taskStats[1].issues).toEqual(['PDF vide'])
    expect(summary.liked).toEqual(['Interface claire'])
    expect(summary.interest).toEqual({ demo: 2, no_contact: 2 })
  })
  it('handles an empty campaign', () => {
    const empty = buildValidationSummary(tasks, [])
    expect(empty.overallSuccessRate).toBe(0)
    expect(empty.taskStats.every((s) => s.severity === null)).toBe(true)
    expect(buildFallbackNarrative({ campaignName: 'X', summary: empty }).priorities).toEqual([])
  })
  it('creates idempotent recommendations only for fragile tasks', () => {
    const drafts = buildRecommendationDrafts('cccccccc-0000', 'FactureFlow', summary)
    expect(drafts).toHaveLength(1)
    expect(drafts[0]).toMatchObject({ priority: 'high', confidence: 'low', theme: 'Test bêta', fingerprint: 'test-cccccccc-bbbbbbbb' })
    expect(drafts[0].uncertainty).toMatch(/Échantillon réduit/)
    expect(drafts[0].action).toContain('PDF vide')
    expect(buildRecommendationDrafts('cccccccc-0000', 'FactureFlow', summary)[0].fingerprint).toBe(drafts[0].fingerprint)
  })
  it('writes a fallback narrative mentioning the weakest task', () => {
    const narrative = buildFallbackNarrative({ campaignName: 'FactureFlow', summary })
    expect(narrative.summary).toContain('Générer une facture')
    expect(narrative.priorities[0]).toContain('38 %')
  })
})
