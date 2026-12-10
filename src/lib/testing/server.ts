import { NextResponse } from 'next/server'
import { getSupabaseAdminClient, getSupabaseServerClient } from '@/lib/supabase/server'
import { computeTesterProgress, type Grade } from './grades'
import { SLOT_STATUSES } from './campaign'
import { queueNotification } from './notify'

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const NO_STORE = { 'Cache-Control': 'no-store' }

export function fail(error: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error, ...extra }, { status, headers: NO_STORE })
}
export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE })
}

export async function requireUser() {
  const supabase = await getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

/** Client service : contourne la RLS. Toujours précédé d'un contrôle d'appartenance explicite. */
export function db() {
  return getSupabaseAdminClient() as any
}

export type TesterRow = {
  user_id: string
  display_name: string
  interests: string[]
  categories: string[]
  digital_level: string
  devices: string[]
  browsers: string[]
  country: string | null
  grade: Grade
  reliability_points: number
  validated_reports: number
  flagged_reports: number
  specializations: string[]
  public_profile: boolean
  suspended_at: string | null
}

export async function getTester(client: any, userId: string): Promise<TesterRow | null> {
  const { data } = await client.from('tester_profiles').select('*').eq('user_id', userId).maybeSingle()
  return data ?? null
}

/** Recalcule grade, points et spécialisations d'un testeur depuis ses rapports jugés. */
export async function recomputeTesterProgress(client: any, testerId: string) {
  const { data, error } = await client
    .from('test_reports')
    .select('validation_status, campaign:campaigns(category)')
    .eq('tester_id', testerId)
    .in('validation_status', ['validated', 'flagged'])
  if (error) throw error
  const outcomes = ((data ?? []) as Array<{ validation_status: 'validated' | 'flagged'; campaign: { category: string } | { category: string }[] | null }>).map((row) => ({
    status: row.validation_status,
    category: Array.isArray(row.campaign) ? row.campaign[0]?.category : row.campaign?.category,
  }))
  const progress = computeTesterProgress(outcomes)
  const { error: updateError } = await client.from('tester_profiles').update({
    grade: progress.grade,
    reliability_points: progress.points,
    validated_reports: progress.validated,
    flagged_reports: progress.flagged,
    specializations: progress.specializations,
    updated_at: new Date().toISOString(),
  }).eq('user_id', testerId)
  if (updateError) throw updateError
  return progress
}

export async function loadOwnedCampaign(client: any, campaignId: string, userId: string) {
  if (!UUID_RE.test(campaignId)) return null
  const { data } = await client.from('campaigns').select('*').eq('id', campaignId).eq('creator_id', userId).maybeSingle()
  return data ?? null
}

export async function countCampaignSlots(client: any, creatorId: string, excludeId?: string) {
  let query = client.from('campaigns').select('id', { count: 'exact', head: true }).eq('creator_id', creatorId).in('status', SLOT_STATUSES)
  if (excludeId) query = query.neq('id', excludeId)
  const { count } = await query
  return count ?? 0
}

/** Candidatures qui occupent une place de testeur dans une campagne. */
export const SEAT_STATUSES = ['accepted', 'in_progress', 'submitted', 'validated', 'flagged'] as const

export async function countSeats(client: any, campaignId: string) {
  const { count } = await client.from('campaign_applications').select('id', { count: 'exact', head: true }).eq('campaign_id', campaignId).in('status', SEAT_STATUSES as unknown as string[])
  return count ?? 0
}

/** Jugement d'un rapport (créateur, validation automatique ou admin) : met à jour le rapport, la candidature et la progression du testeur. */
export async function judgeReport(client: any, report: { id: string; application_id: string; tester_id: string }, verdict: 'validated' | 'flagged', by: 'creator' | 'auto' | 'admin', reason: string | null) {
  const now = new Date().toISOString()
  const { error } = await client.from('test_reports').update({
    validation_status: verdict, validated_at: now, validated_by: by, flag_reason: verdict === 'flagged' ? reason : null,
  }).eq('id', report.id)
  if (error) throw error
  const { error: appError } = await client.from('campaign_applications').update({ status: verdict, updated_at: now }).eq('id', report.application_id)
  if (appError) throw appError
  const progress = await recomputeTesterProgress(client, report.tester_id)
  // Notification du testeur : validation (avec sa récompense) ou signalement. Hors transaction : un échec n'annule rien.
  const { data: context } = await client.from('test_reports').select('campaign:campaigns(id, name, perk_reveal)').eq('id', report.id).maybeSingle()
  const campaign = Array.isArray(context?.campaign) ? context.campaign[0] : context?.campaign
  if (campaign) {
    queueNotification(client, verdict === 'validated'
      ? { kind: 'report_validated', userId: report.tester_id, key: `report:${report.id}:validated`, campaignId: campaign.id, campaignName: campaign.name, reward: campaign.perk_reveal ?? null }
      : { kind: 'report_flagged', userId: report.tester_id, key: `report:${report.id}:flagged`, campaignId: campaign.id, campaignName: campaign.name, reason: reason ?? 'Non précisé' })
  }
  return progress
}
