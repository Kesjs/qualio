import { describe, expect, it } from 'vitest'
import { canTransitionApplication, canTransitionCampaign, isCampaignEditable, parseCampaignInput } from './campaign'

const valid = {
  site_id: '11111111-1111-1111-1111-111111111111',
  name: 'FactureFlow bêta', saas_url: 'facture-flow.com', description: 'Un logiciel de facturation simple.', category: 'finance', stage: 'beta', testers_wanted: 10,
  tasks: [{ title: 'S’inscrire', instructions: 'Créez un compte' }, { title: 'Créer un client' }],
}

describe('parseCampaignInput', () => {
  it('accepts a valid campaign and normalises the url', () => {
    const r = parseCampaignInput(valid)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value.saas_url).toBe('https://facture-flow.com')
      expect(r.value.min_grade).toBe('explorer')
      expect(r.value.visibility).toBe('public')
      expect(r.value.tasks).toHaveLength(2)
    }
  })
  it.each([
    ['name', { name: 'ab' }],
    ['url', { saas_url: 'http://localhost:3000' }],
    ['description', { description: 'court' }],
    ['category', { category: 'nope' }],
    ['stage', { stage: 'alpha' }],
    ['testers', { testers_wanted: 0 }],
    ['testers max', { testers_wanted: 501 }],
    ['grade', { min_grade: 'god' }],
    ['visibility', { visibility: 'secret' }],
    ['no tasks', { tasks: [] }],
    ['task title', { tasks: [{ title: 'a' }] }],
    ['site', { site_id: 'x' }],
  ])('rejects invalid %s', (_label, patch) => {
    expect(parseCampaignInput({ ...valid, ...patch }).ok).toBe(false)
  })
  it('rejects more than 8 tasks', () => {
    expect(parseCampaignInput({ ...valid, tasks: Array.from({ length: 9 }, (_, i) => ({ title: `Tâche ${i + 1}` })) }).ok).toBe(false)
  })
})

describe('status machines', () => {
  it('follows the campaign lifecycle', () => {
    expect(canTransitionCampaign('draft', 'pending_review')).toBe(true)
    expect(canTransitionCampaign('draft', 'active')).toBe(false)
    expect(canTransitionCampaign('pending_review', 'active')).toBe(true)
    expect(canTransitionCampaign('pending_review', 'rejected')).toBe(true)
    expect(canTransitionCampaign('rejected', 'draft')).toBe(true)
    expect(canTransitionCampaign('active', 'paused')).toBe(true)
    expect(canTransitionCampaign('paused', 'active')).toBe(true)
    expect(canTransitionCampaign('completed', 'active')).toBe(false)
  })
  it('only lets draft or rejected campaigns be edited', () => {
    expect(isCampaignEditable('draft')).toBe(true)
    expect(isCampaignEditable('rejected')).toBe(true)
    expect(isCampaignEditable('active')).toBe(false)
  })
  it('follows the application lifecycle', () => {
    expect(canTransitionApplication('applied', 'accepted')).toBe(true)
    expect(canTransitionApplication('applied', 'in_progress')).toBe(false)
    expect(canTransitionApplication('accepted', 'in_progress')).toBe(true)
    expect(canTransitionApplication('in_progress', 'submitted')).toBe(true)
    expect(canTransitionApplication('submitted', 'validated')).toBe(true)
    expect(canTransitionApplication('submitted', 'flagged')).toBe(true)
    expect(canTransitionApplication('flagged', 'validated')).toBe(true)
    expect(canTransitionApplication('validated', 'flagged')).toBe(false)
    expect(canTransitionApplication('rejected', 'accepted')).toBe(false)
  })
})
