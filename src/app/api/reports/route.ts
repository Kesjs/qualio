/**
 * API Route: GET/POST /api/reports
 * Gérer les rapports de test
 */

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET - Récupérer les rapports
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const campaignId = searchParams.get('campaignId')
    const status = searchParams.get('status') // 'pending' | 'validated' | 'flagged'
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')

    // Get user role to determine which reports they can see
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    let query = supabase
      .from('test_reports')
      .select(
        `
        *,
        application:campaign_applications(
          campaign:campaigns(id, name, creator_id),
          tester_profile:tester_profiles(display_name, grade)
        ),
        tasks:test_report_tasks(*)
      `,
        { count: 'exact' }
      )

    // Apply access control based on role
    if (profile?.role === 'client') {
      // Clients see reports for their campaigns only
      query = query.in(
        'campaign_id',
        supabase
          .from('campaigns')
          .select('id')
          .eq('creator_id', user.id)
      )
    } else if (profile?.role === 'tester') {
      // Testers see only their own reports
      query = query.eq('tester_id', user.id)
    }
    // Admins see all reports (no additional filtering)

    // Apply filters
    if (campaignId) {
      query = query.eq('campaign_id', campaignId)
    }

    if (status && ['pending', 'validated', 'flagged'].includes(status)) {
      query = query.eq('validation_status', status)
    }

    // Apply pagination
    query = query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    const { data: reports, count, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      {
        reports,
        pagination: {
          limit,
          offset,
          total: count,
          hasMore: offset + limit < (count || 0),
        },
      },
      { status: 200 }
    )
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST - Créer un rapport
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      campaign_id,
      browser,
      device,
      overall_rating,
      liked,
      general_impression,
      interest,
      contact_consent,
      task_results,
    } = body

    // Validation
    if (!campaign_id || !browser || !device || !overall_rating) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Find the application
    const { data: application } = await supabase
      .from('campaign_applications')
      .select('id')
      .eq('campaign_id', campaign_id)
      .eq('tester_id', user.id)
      .eq('status', 'accepted')
      .single()

    if (!application) {
      return NextResponse.json(
        { error: 'No accepted application found for this campaign' },
        { status: 403 }
      )
    }

    // Check if report already exists for this application
    const { data: existingReport } = await supabase
      .from('test_reports')
      .select('id')
      .eq('application_id', application.id)
      .single()

    if (existingReport) {
      return NextResponse.json(
        { error: 'Report already submitted for this application' },
        { status: 409 }
      )
    }

    // Validate interest/consent logic
    const shouldHaveConsent = interest !== 'no_contact'
    if (shouldHaveConsent && !contact_consent) {
      return NextResponse.json(
        { error: 'Contact consent is required for the selected interest level' },
        { status: 400 }
      )
    }

    // Create report
    const { data: report, error: reportError } = await supabase
      .from('test_reports')
      .insert({
        application_id: application.id,
        campaign_id,
        tester_id: user.id,
        browser,
        device,
        overall_rating,
        liked: liked || null,
        general_impression: general_impression || null,
        interest,
        contact_consent,
        validation_status: 'pending',
      })
      .select()
      .single()

    if (reportError) {
      return NextResponse.json({ error: reportError.message }, { status: 400 })
    }

    // Create task results if provided
    if (task_results && Array.isArray(task_results) && task_results.length > 0) {
      const { error: tasksError } = await supabase
        .from('test_report_tasks')
        .insert(
          task_results.map((result: any) => ({
            report_id: report.id,
            task_id: result.task_id,
            result: result.result,
            difficulty: result.difficulty || null,
            issues: result.issues || null,
            repro_steps: result.repro_steps || null,
            expected: result.expected || null,
            actual: result.actual || null,
            suggestion: result.suggestion || null,
          }))
        )

      if (tasksError) {
        console.error('Error creating task results:', tasksError)
        // Don't fail the entire request if task results fail
      }
    }

    // Update application status
    await supabase
      .from('campaign_applications')
      .update({ status: 'submitted', submitted_at: new Date() })
      .eq('id', application.id)

    // TODO: Send notification to campaign creator
    // TODO: Create wallet transaction if auto-validated

    return NextResponse.json(report, { status: 201 })
  } catch (error) {
    console.error('Report creation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
