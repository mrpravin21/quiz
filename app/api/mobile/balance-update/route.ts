import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Use Service Role Key if you want to bypass RLS, but for now using Anon for simplicity.
// In a real mobile app, you might want to secure this with a secret header or better auth.
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: Request) {
    try {
        const { userId, amount, reason, action = 'increment' } = await req.json()

        if (!userId || amount === undefined) {
            return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
        }

        // 1. Get current balance (Assuming 'coins' or just using 'xp' for now)
        // Note: The user asked to "update balance". I will check if 'coins' exists or fallback to XP.
        // For this implementation, I will treat 'xp' as the balance unless they add a 'coins' column.

        // However, to be "future proof" for their request, I'll attempt to update a 'balance' column
        // If it fails, I'll return an error suggesting they add the column.

        // Fetch current user
        const { data: profile } = await supabase.from('profiles').select('balance, xp').eq('id', userId).single()

        if (!profile) return NextResponse.json({ error: 'User not found' }, { status: 404 })

        const currentBalance = profile.balance || 0
        const newBalance = action === 'increment' ? currentBalance + amount : currentBalance - amount

        // Update
        // NOTE: This assumes a 'balance' column exists. If not, this might throw.
        const { data: updated, error } = await supabase
            .from('profiles')
            .update({ balance: newBalance })
            .eq('id', userId)
            .select()
            .single()

        if (error) {
            // Fallback: If 'balance' col fails, maybe they meant XP?
            // But for a "balance update" API, explicit is better.
            return NextResponse.json({ error: 'Failed to update balance. Does the "balance" column exist?', details: error.message }, { status: 500 })
        }

        return NextResponse.json({
            success: true,
            newBalance: updated.balance,
            message: `Balance ${action}ed by ${amount} for ${reason}`
        })

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
