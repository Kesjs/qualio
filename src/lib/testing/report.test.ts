import { describe, expect, it } from 'vitest'
import { parseReportInput } from './report'

const ids = ['t1', 't2']
const base = {
  browser: 'Safari', device: 'iPhone', overall_rating: 4, interest: 'free_trial',
  tasks: [{ task_id: 't1', result: 'success' }, { task_id: 't2', result: 'impossible', issues: 'Le bouton ne répond pas', repro_steps: '1. Ouvrir 2. Cliquer' }],
}

describe('parseReportInput', () => {
  it('accepts a complete report', () => {
    const r = parseReportInput(base, ids)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value.tasks[1]).toMatchObject({ result: 'impossible', repro_steps: '1. Ouvrir 2. Cliquer' })
  })
  it('requires every campaign task exactly once', () => {
    expect(parseReportInput({ ...base, tasks: [base.tasks[0]] }, ids).ok).toBe(false)
    expect(parseReportInput({ ...base, tasks: [base.tasks[0], base.tasks[0]] }, ids).ok).toBe(false)
    expect(parseReportInput({ ...base, tasks: [base.tasks[0], { task_id: 'zz', result: 'success' }] }, ids).ok).toBe(false)
  })
  it('requires a description for difficult or impossible tasks', () => {
    const r = parseReportInput({ ...base, tasks: [base.tasks[0], { task_id: 't2', result: 'difficult' }] }, ids)
    expect(r.ok).toBe(false)
  })
  it('validates device, browser, rating, interest and attachment', () => {
    expect(parseReportInput({ ...base, browser: '' }, ids).ok).toBe(false)
    expect(parseReportInput({ ...base, device: 'x' }, ids).ok).toBe(false)
    expect(parseReportInput({ ...base, overall_rating: 6 }, ids).ok).toBe(false)
    expect(parseReportInput({ ...base, interest: 'maybe' }, ids).ok).toBe(false)
    const bad = { ...base, tasks: [{ task_id: 't1', result: 'success', attachment_url: 'javascript:alert(1)' }, base.tasks[1]] }
    expect(parseReportInput(bad, ids).ok).toBe(false)
    const good = { ...base, tasks: [{ task_id: 't1', result: 'success', attachment_url: 'https://loom.com/share/abc' }, base.tasks[1]] }
    expect(parseReportInput(good, ids).ok).toBe(true)
  })
  it('rejects unknown results and out-of-range difficulty', () => {
    expect(parseReportInput({ ...base, tasks: [{ task_id: 't1', result: 'meh' }, base.tasks[1]] }, ids).ok).toBe(false)
    expect(parseReportInput({ ...base, tasks: [{ task_id: 't1', result: 'success', difficulty: 9 }, base.tasks[1]] }, ids).ok).toBe(false)
  })
})
