import { describe, expect, it } from 'vitest'
import { checkCampaignAgainstPlan } from './quotas'

const base = { testers_wanted: 5, min_grade: 'explorer' as const, visibility: 'public' as const }

describe('campaign plan quotas', () => {
  it('limits free plan to one campaign and 5 testers', () => {
    expect(checkCampaignAgainstPlan('free', base, 0)).toEqual({ ok: true })
    expect(checkCampaignAgainstPlan('free', base, 1)).toMatchObject({ ok: false, code: 'slots' })
    expect(checkCampaignAgainstPlan('free', { ...base, testers_wanted: 6 }, 0)).toMatchObject({ ok: false, code: 'testers' })
  })
  it('does not count the campaign being submitted against its own slot', () => {
    expect(checkCampaignAgainstPlan('free', base, 1, { excludeSelf: true })).toEqual({ ok: true })
  })
  it('reserves grade targeting for paid plans', () => {
    expect(checkCampaignAgainstPlan('free', { ...base, min_grade: 'confirmed' }, 0)).toMatchObject({ ok: false, code: 'targeting' })
    expect(checkCampaignAgainstPlan('pro', { ...base, min_grade: 'confirmed' }, 0)).toEqual({ ok: true })
  })
  it('reserves private betas for the agency plan', () => {
    expect(checkCampaignAgainstPlan('pro', { ...base, visibility: 'private' }, 0)).toMatchObject({ ok: false, code: 'private' })
    expect(checkCampaignAgainstPlan('agency', { ...base, visibility: 'private', min_grade: 'elite' }, 0)).toEqual({ ok: true })
  })
  it('scales limits by plan', () => {
    expect(checkCampaignAgainstPlan('pro', { ...base, testers_wanted: 31 }, 0)).toMatchObject({ ok: false })
    expect(checkCampaignAgainstPlan('agency', { ...base, testers_wanted: 100 }, 19)).toEqual({ ok: true })
    expect(checkCampaignAgainstPlan('agency', base, 20)).toMatchObject({ ok: false })
  })
})
