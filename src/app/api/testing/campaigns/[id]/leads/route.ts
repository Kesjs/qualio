import { NextRequest, NextResponse } from 'next/server'
import { getUserPlan } from '@/lib/billing/limits'
import { INTEREST_LABELS, type Interest } from '@/lib/testing/constants'
import { canSeeLeadDetails } from '@/lib/testing/quotas'
import { db, fail, loadOwnedCampaign, requireUser } from '@/lib/testing/server'

type Params = { params: Promise<{ id: string }> }

function cell(value: string | null | undefined) {
  const text = String(value ?? '').replace(/\r?\n/g, ' ')
  // Neutralise les formules de tableur (=, +, -, @) saisies par un testeur.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

/** Export CSV des testeurs qui ont consenti à être recontactés (plans Pro et Agence). */
export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const user = await requireUser()
  if (!user) return fail('Non autorisé.', 401)
  const client = db()
  const campaign = await loadOwnedCampaign(client, id, user.id)
  if (!campaign) return fail('Campagne introuvable.', 404)
  const plan = await getUserPlan(client, user.id)
  if (!canSeeLeadDetails(plan)) return fail('L’export des testeurs intéressés est disponible à partir du plan Pro.', 402)

  const { data: reports } = await client.from('test_reports').select('tester_id, interest, created_at').eq('campaign_id', id).eq('contact_consent', true).neq('validation_status', 'flagged')
  const rows = (reports ?? []) as Array<{ tester_id: string; interest: Interest; created_at: string }>
  const lines = ['Nom,Email,Intérêt,Date du rapport']
  for (const row of rows) {
    const [{ data: profile }, authUser] = await Promise.all([
      client.from('tester_profiles').select('display_name').eq('user_id', row.tester_id).maybeSingle(),
      client.auth.admin.getUserById(row.tester_id),
    ])
    lines.push([cell(profile?.display_name), cell(authUser.data.user?.email), cell(INTEREST_LABELS[row.interest]), cell(row.created_at.slice(0, 10))].join(','))
  }
  return new NextResponse(`\uFEFF${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="testeurs-interesses-${id.slice(0, 8)}.csv"`, 'Cache-Control': 'no-store' },
  })
}
