import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { userId, finalScore, xpGained, levelReached, timestamp } = body;

        console.log('--- SYNC PROGRESS ---');
        console.log(`User: ${userId}`);
        console.log(`Score: ${finalScore}`);
        console.log(`XP: ${xpGained}`);
        console.log(`Level: ${levelReached}`);
        console.log(`Time: ${timestamp}`);
        console.log('---------------------');

        // Mock successful response
        return NextResponse.json({ success: true, message: 'Progress synced successfully' });
    } catch (error) {
        console.error('Error syncing progress:', error);
        return NextResponse.json({ success: false, error: 'Failed to sync progress' }, { status: 500 });
    }
}
