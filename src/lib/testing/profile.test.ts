import { describe, expect, it } from 'vitest'
import { parseTesterProfile } from './profile'

const ok = { display_name: 'Ken', interests: ['IA', 'facturation'], categories: ['ia'], digital_level: 'advanced', devices: ['iPhone'], browsers: ['Safari'], country: 'Bénin' }
describe('parseTesterProfile', () => {
  it('accepts a valid profile', () => {
    const r = parseTesterProfile(ok)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value.public_profile).toBe(false)
  })
  it.each([
    [{ display_name: 'K' }], [{ digital_level: 'god' }], [{ devices: [] }], [{ browsers: ['Netscape'] }], [{ categories: ['nope'] }], [{ interests: ['a'] }],
  ])('rejects %j', (patch) => expect(parseTesterProfile({ ...ok, ...patch }).ok).toBe(false))
  it('deduplicates interests', () => {
    const r = parseTesterProfile({ ...ok, interests: ['IA', 'IA'] })
    expect(r.ok && r.value.interests).toEqual(['IA'])
  })
})
