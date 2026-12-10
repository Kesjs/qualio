import { describe, expect, it } from 'vitest'
import { buildNotificationEmail } from './notify'
import type { TestNotification } from './notify'

const base = { userId: 'u', key: 'k', campaignId: 'c1', campaignName: 'Mon <SaaS> & Co' }
const origin = 'https://app.test'

describe('test notification emails', () => {
  it('links to the right page for each kind', () => {
    const cases: Array<[TestNotification, string]> = [
      [{ ...base, kind: 'application_accepted' }, '/tester/campaigns/c1'],
      [{ ...base, kind: 'report_validated', reward: null }, '/tester/profile'],
      [{ ...base, kind: 'report_flagged', reason: 'Vide' }, '/tester/missions'],
      [{ ...base, kind: 'campaign_approved' }, '/dashboard/campaigns/c1'],
      [{ ...base, kind: 'campaign_rejected', reason: 'Lien cassé' }, '/dashboard/campaigns/c1'],
      [{ ...base, kind: 'report_received', testerName: 'Awa' }, '/dashboard/campaigns/c1'],
    ]
    for (const [notification, path] of cases) {
      const email = buildNotificationEmail(notification, origin)
      expect(email.html).toContain(`${origin}${path}`)
      expect(email.subject.length).toBeGreaterThan(5)
    }
  })
  it('puts the reward in the validation email only when there is one', () => {
    expect(buildNotificationEmail({ ...base, kind: 'report_validated', reward: 'CODE-50' }, origin).text).toContain('CODE-50')
    expect(buildNotificationEmail({ ...base, kind: 'report_validated', reward: null }, origin).text).not.toContain('récompense')
  })
  it('escapes dynamic values in the HTML', () => {
    const html = buildNotificationEmail({ ...base, kind: 'report_flagged', reason: '<script>alert(1)</script>' }, origin).html
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('Mon <SaaS>')
    expect(html).toContain('Mon &lt;SaaS&gt; &amp; Co')
  })
})
