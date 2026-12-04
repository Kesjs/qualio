import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const { admin, getUserPlanMock } = vi.hoisted(() => {
  const admin = { from: vi.fn() }
  const getUserPlanMock = vi.fn()
  return { admin, getUserPlanMock }
})

vi.mock('@/lib/supabase/server', () => ({ getSupabaseAdminClient: () => admin }))
vi.mock('@/lib/billing/limits', () => ({ getUserPlan: getUserPlanMock }))

import { GET } from './route'

function makeShowcaseAdmin(options: {
  source: Record<string, unknown> | null
  siteName?: string
  ratedRows?: Array<{ rating: number | null }>
  featuredRows?: Array<{ author_name: string | null; rating: number | null; content: string; created_at: string }>
}) {
  admin.from.mockImplementation((table: string) => {
    if (table === 'collection_sources') {
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: options.source, error: null }),
            }),
          }),
        }),
      }
    }
    if (table === 'sites') {
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { name: options.siteName ?? 'Mon Site' }, error: null }),
          }),
        }),
      }
    }
    if (table === 'feedback_items') {
      return {
        select: (cols: string) => {
          if (cols === 'rating') {
            return {
              eq: () => ({
                neq: () => ({
                  not: async () => ({ data: options.ratedRows ?? [], error: null }),
                }),
              }),
            }
          }
          return {
            eq: () => ({
              neq: () => ({
                eq: () => ({
                  eq: () => ({
                    order: () => ({
                      order: () => ({
                        limit: async (max: number) => ({
                          data: (options.featuredRows ?? []).slice(0, max),
                          error: null,
                        }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }
        },
      }
    }
    throw new Error(`Unexpected table ${table}`)
  })
}

describe('public showcase API', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('rejects short or missing keys', async () => {
    const res = await GET(new NextRequest('http://localhost/api/public/showcase?key=abc'))
    expect(res.status).toBe(400)
  })

  it('computes average across all rated reviews, limits free plan to 3, and hides emails', async () => {
    getUserPlanMock.mockResolvedValue('free')
    makeShowcaseAdmin({
      source: { site_id: 's1', user_id: 'u1', active: true, display_name: 'Boutique Test', accent_color: '#ee6018' },
      ratedRows: [{ rating: 5 }, { rating: 2 }, { rating: 5 }],
      featuredRows: [
        { author_name: 'Alice', rating: 5, content: 'Top 1', created_at: '2026-12-01T10:00:00Z' },
        { author_name: null, rating: 5, content: 'Top 2', created_at: '2026-12-01T10:00:00Z' },
        { author_name: 'Bob', rating: 4, content: 'Top 3', created_at: '2026-12-01T10:00:00Z' },
        { author_name: 'Claire', rating: 5, content: 'Top 4', created_at: '2026-12-01T10:00:00Z' },
      ],
    })

    const res = await GET(new NextRequest('http://localhost/api/public/showcase?key=12345678901234567890'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Boutique Test')
    expect(body.count).toBe(3)
    expect(body.average).toBe(4)
    expect(body.hideBranding).toBe(false)
    expect(body.reviews).toHaveLength(3)
    expect(body.reviews[1].authorName).toBe('Client vérifié')
    expect(JSON.stringify(body)).not.toContain('author_email')
  })

  it('hides branding for agency plan', async () => {
    getUserPlanMock.mockResolvedValue('agency')
    makeShowcaseAdmin({
      source: { site_id: 's1', user_id: 'u1', active: true, display_name: null, accent_color: null },
      siteName: 'Client Agence',
      ratedRows: [{ rating: 5 }],
      featuredRows: [{ author_name: 'Luc', rating: 5, content: 'Parfait', created_at: '2026-12-01T10:00:00Z' }],
    })

    const res = await GET(new NextRequest('http://localhost/api/public/showcase?key=12345678901234567890'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.name).toBe('Client Agence')
    expect(body.hideBranding).toBe(true)
  })
})
