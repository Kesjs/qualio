import { NextRequest, NextResponse } from 'next/server'
import { AUTO_VALIDATE_AFTER_DAYS } from '@/lib/testing/constants'
import { db, judgeReport } from '@/lib/testing/server'

export const maxDuration = 60

/** Valide automatiquement les rapports restés sans réponse du créateur depuis 7 jours, pour ne pas pénaliser les testeurs. */
export async function GET(request: NextRequest) {
  const expected = process.env.CRON_SECRET
  const supplied = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || request.headers.get('x-cron-secret')
  if (!expected || supplied !== expected) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const client = db()
  const cutoff = new Date(Date.now() - AUTO_VALIDATE_AFTER_DAYS * 24 * 3600_000).toISOString()
  const { data, error } = await client.from('test_reports').select('id, application_id, tester_id').eq('validation_status', 'pending').lte('created_at', cutoff).limit(100)
  if (error) return NextResponse.json({ error: 'Impossible de charger les rapports.' }, { status: 500 })
  let validated = 0
  for (const report of (data ?? []) as Array<{ id: string; application_id: string; tester_id: string }>) {
    try {
      await judgeReport(client, report, 'validated', 'auto', null)
      validated += 1
    } catch (cause) {
      console.error('[cron test-reports] échec', report.id, cause instanceof Error ? cause.message : cause)
    }
  }
  return NextResponse.json({ processed: (data ?? []).length, validated })
}
