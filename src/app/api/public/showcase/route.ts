import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { getUserPlan } from '@/lib/billing/limits'
import { BILLING_PLANS } from '@/lib/billing/plans'

function corsHeaders(extra: Record<string, string> = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    ...extra,
  }
}

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get('key')?.trim() ?? ''
  if (!key || key.length < 16) {
    return NextResponse.json({ error: 'Clé de source invalide.' }, { status: 400, headers: corsHeaders() })
  }

  const admin = getSupabaseAdminClient() as any
  const { data: source, error: sourceError } = await admin
    .from('collection_sources')
    .select('site_id, user_id, active, display_name, accent_color')
    .eq('public_key', key)
    .eq('type', 'widget')
    .maybeSingle()

  if (sourceError) {
    console.error('[Public showcase] source lookup failed', sourceError)
    return NextResponse.json({ error: 'Service indisponible.' }, { status: 503, headers: corsHeaders() })
  }

  if (!source || !source.active) {
    return NextResponse.json({ error: 'Source inactive ou introuvable.' }, { status: 404, headers: corsHeaders() })
  }

  const plan = await getUserPlan(admin, source.user_id)
  const maxReviews = BILLING_PLANS[plan].showcaseMax
  const hideBranding = BILLING_PLANS[plan].hideShowcaseBranding

  const [{ data: site }, { data: ratedRows }, { data: featuredRows }] = await Promise.all([
    admin.from('sites').select('name').eq('id', source.site_id).maybeSingle(),
    admin
      .from('feedback_items')
      .select('rating')
      .eq('site_id', source.site_id)
      .neq('status', 'archived')
      .not('rating', 'is', null),
    admin
      .from('feedback_items')
      .select('author_name, rating, content, created_at')
      .eq('site_id', source.site_id)
      .neq('status', 'archived')
      .eq('public_consent', true)
      .eq('is_featured', true)
      .order('featured_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .limit(maxReviews),
  ])

  const validRatings = ((ratedRows ?? []) as Array<{ rating: number | null }>)
    .map((row) => row.rating)
    .filter((value): value is number => typeof value === 'number' && value >= 1 && value <= 5)

  const count = validRatings.length
  const average = count > 0 ? Math.round((validRatings.reduce((sum, n) => sum + n, 0) / count) * 10) / 10 : null

  const reviews = ((featuredRows ?? []) as Array<{ author_name: string | null; rating: number | null; content: string; created_at: string }>).map(
    (row) => ({
      authorName: row.author_name?.trim() || 'Client vérifié',
      rating: row.rating,
      content: row.content,
      createdAt: row.created_at,
    }),
  )

  return NextResponse.json(
    {
      name: source.display_name?.trim() || site?.name?.trim() || 'Avis clients',
      accentColor:
        source.accent_color && /^#[0-9a-f]{6}$/i.test(source.accent_color) ? source.accent_color : '#c2410c',
      average,
      count,
      hideBranding,
      reviews,
    },
    {
      headers: corsHeaders({
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      }),
    },
  )
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() })
}
