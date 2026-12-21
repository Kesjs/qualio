/**
 * API Route: GET /api/wallets/transactions
 * Récupérer l'historique des transactions du portefeuille
 */

import { getSupabaseServerClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

/**
 * GET - Récupérer les transactions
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
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')
    const type = searchParams.get('type') // 'credit' | 'debit' | null

    // Build query
    let query = supabase
      .from('wallet_transactions')
      .select(
        `
        *,
        report:test_reports(
          id,
          campaign:campaigns(id, name)
        )
      `,
        { count: 'exact' }
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    // Apply type filter if provided
    if (type && (type === 'credit' || type === 'debit')) {
      query = query.eq('type', type)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data: transactions, count, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json(
      {
        transactions,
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
