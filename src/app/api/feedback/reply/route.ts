import { NextRequest, NextResponse } from 'next/server'
import { getAuthedContext } from '@/lib/supabase/auth'
import { getSupabaseAdminClient } from '@/lib/supabase/server'
import { BILLING_PLANS } from '@/lib/billing/plans'
import { getUserPlan } from '@/lib/billing/limits'
import { generateFeedbackReply, type ReplyTone } from '@/lib/feedback/reply'

function monthKey() {
  const now = new Date()
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
}

export async function POST(request: NextRequest) {
  const { supabase, userId } = await getAuthedContext()
  if (!userId) return NextResponse.json({ error: 'Non connecté.' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as { feedbackId?: unknown; tone?: unknown } | null
  const feedbackId = typeof body?.feedbackId === 'string' ? body.feedbackId.trim() : ''
  const tone: ReplyTone = body?.tone === 'warm' ? 'warm' : 'professional'
  if (!feedbackId) return NextResponse.json({ error: 'Avis manquant.' }, { status: 400 })

  const { data: item, error: itemError } = await (supabase as any)
    .from('feedback_items')
    .select('id, site_id, content, author_name, rating, metadata')
    .eq('id', feedbackId)
    .eq('user_id', userId)
    .maybeSingle()

  if (itemError) return NextResponse.json({ error: 'Impossible de charger cet avis.' }, { status: 500 })
  if (!item) return NextResponse.json({ error: 'Avis introuvable.' }, { status: 404 })

  const plan = await getUserPlan(supabase as any, userId)
  const monthlyLimit = BILLING_PLANS[plan].replyMonthlyLimit
  const admin = getSupabaseAdminClient() as any
  const key = monthKey()

  const { data: usageRows, error: usageError } = await admin
    .from('feedback_ai_usage')
    .select('site_id, reply_count')
    .eq('user_id', userId)
    .eq('month_key', key)

  if (usageError) {
    return NextResponse.json({ error: 'Impossible de vérifier votre quota de réponses.' }, { status: 500 })
  }

  const rows = (usageRows ?? []) as Array<{ site_id: string; reply_count: number | null }>
  const used = rows.reduce((sum, row) => sum + (row.reply_count ?? 0), 0)
  if (used >= monthlyLimit) {
    return NextResponse.json(
      {
        error: `Vous avez atteint la limite de ${monthlyLimit} réponses IA ce mois-ci.${plan === 'free' ? ' Passez à Pro pour 200 réponses/mois.' : ''}`,
        quota: 'reply',
        used,
        limit: monthlyLimit,
      },
      { status: 429 },
    )
  }

  const { data: site } = await (supabase as any)
    .from('sites')
    .select('name')
    .eq('id', item.site_id)
    .maybeSingle()

  const rating =
    typeof item.rating === 'number'
      ? item.rating
      : typeof item.metadata?.rating === 'number'
        ? item.metadata.rating
        : null

  let reply: string | null = null
  try {
    reply = await generateFeedbackReply({
      content: item.content,
      authorName: item.author_name,
      rating,
      projectName: site?.name?.trim() || 'notre équipe',
      tone,
    })
  } catch (error) {
    console.error('[Feedback reply] generation failed', error)
    return NextResponse.json({ error: 'La génération de réponse a échoué. Réessayez.' }, { status: 502 })
  }

  if (!reply) {
    return NextResponse.json({ error: 'Aucune réponse générée pour le moment.' }, { status: 502 })
  }

  const currentSiteCount = rows.find((row) => row.site_id === item.site_id)?.reply_count ?? 0
  await admin.from('feedback_ai_usage').upsert(
    {
      site_id: item.site_id,
      user_id: userId,
      month_key: key,
      reply_count: currentSiteCount + 1,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'site_id,month_key' },
  )

  return NextResponse.json({
    reply,
    used: used + 1,
    limit: monthlyLimit,
    remaining: Math.max(0, monthlyLimit - (used + 1)),
  })
}
