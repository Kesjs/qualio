/**
 * API Route: GET/PUT /api/notifications/preferences
 * Manage user notification preferences
 */

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET - Retrieve notification preferences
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

    // Get preferences or create defaults
    let { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!prefs) {
      // Create default preferences
      const { data: newPrefs } = await supabase
        .from('notification_preferences')
        .insert({
          user_id: user.id,
          email_campaign_created: true,
          email_application_accepted: true,
          email_report_validated: true,
          email_payout_completed: true,
          email_weekly_digest: true,
          push_enabled: false,
          sms_enabled: false,
        })
        .select()
        .single()

      prefs = newPrefs
    }

    return NextResponse.json(prefs)
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * PUT - Update notification preferences
 */
export async function PUT(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    // Validate preference keys
    const validKeys = [
      'email_campaign_created',
      'email_application_accepted',
      'email_report_validated',
      'email_payout_completed',
      'email_weekly_digest',
      'push_enabled',
      'sms_enabled',
    ]

    const sanitizedBody: Record<string, any> = {}
    Object.entries(body).forEach(([key, value]) => {
      if (validKeys.includes(key) && typeof value === 'boolean') {
        sanitizedBody[key] = value
      }
    })

    if (Object.keys(sanitizedBody).length === 0) {
      return NextResponse.json(
        { error: 'No valid preferences provided' },
        { status: 400 }
      )
    }

    // Update preferences
    const { data: updated, error } = await supabase
      .from('notification_preferences')
      .update({
        ...sanitizedBody,
        updated_at: new Date(),
      })
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(updated)
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
