'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getOrCreateProfile } from '@/lib/getOrCreateProfile'
import GlassCard from '@/app/components/ui/GlassCard'
import NeonButton from '@/app/components/ui/NeonButton'
import { Trophy, Crown, Medal, TrendingUp, Users, X, MapPin } from 'lucide-react'
import { UserProfile } from '@/types'

export default function Dashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [leaderboard, setLeaderboard] = useState<any[]>([])
  const [selectedUser, setSelectedUser] = useState<any>(null) // For Modal

  // FETCH DATA & REALTIME
  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }

      try {
        // 1. Get Current User
        const profile = await getOrCreateProfile(session.user.id)
        setUserProfile(profile)

        // 2. Initial Leaderboard Fetch
        await fetchLeaderboard()

      } catch (error) {
        console.error("Profile fetch error:", error)
      } finally {
        setLoading(false)
      }
    }
    init()

    // 3. Realtime Subscription
    const channel = supabase
      .channel('public:profiles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        fetchLeaderboard() // Refresh on any change
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [router])

  const fetchLeaderboard = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('xp', { ascending: false })
      .limit(1000)

    if (data) setLeaderboard(data)
  }

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center text-indigo-400">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500 mr-3"></div>
        Loading Neural Interface...
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6 md:p-10 relative">
      <header className="flex justify-between items-center mb-10">
        <div>
          <h1 className="text-4xl font-extrabold font-sora bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-fuchsia-400">
            Lumina Dashboard
          </h1>
          <p className="text-white/60 font-inter mt-1">
            Welcome, {userProfile?.username || 'Agent'}. Global Rankings Active.
          </p>
        </div>
        <div className="flex gap-4">
          <NeonButton variant="secondary" onClick={() => router.push('/profile')}>
            Profile
          </NeonButton>
          <NeonButton onClick={() => router.push('/quiz')}>
            Start Quiz
          </NeonButton>
        </div>
      </header>

      {/* Masonry-style Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

        {/* Top Performer - Spans 2 cols */}
        {leaderboard.length > 0 && (
          <GlassCard
            onClick={() => setSelectedUser(leaderboard[0])}
            className="col-span-1 md:col-span-2 lg:col-span-2 p-8 flex flex-col justify-between min-h-[300px] relative overflow-hidden group hover:border-violet-500/50 transition-colors cursor-pointer"
          >
            <div className="absolute top-0 right-0 p-4 opacity-50 group-hover:opacity-100 transition-opacity">
              <Crown className="w-16 h-16 text-yellow-500 rotate-12" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-yellow-400 mb-2 font-mono text-sm tracking-wider">
                <Trophy className="w-4 h-4" />
                <span>#1 LEADER</span>
              </div>
              <h2 className="text-3xl font-bold font-sora">{leaderboard[0].username}</h2>
              <p className="text-white/60">Level {leaderboard[0].current_level} • Neural Master</p>
            </div>
            <div className="mt-8">
              <p className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400 font-sora">
                {leaderboard[0].xp.toLocaleString()}
              </p>
              <p className="text-sm text-white/40 mt-1 uppercase tracking-widest">Total XP</p>
            </div>
          </GlassCard>
        )}

        {/* Stats Card */}
        <GlassCard className="col-span-1 p-6 flex flex-col justify-center items-center text-center hover:bg-white/5 transition-colors">
          <div className="bg-violet-500/20 p-4 rounded-full mb-4">
            <TrendingUp className="w-8 h-8 text-violet-400" />
          </div>
          <h3 className="text-2xl font-bold font-sora text-white">Top 5%</h3>
          <p className="text-white/50 text-sm">Global Ranking</p>
        </GlassCard>

        {/* Community Card */}
        <GlassCard className="col-span-1 p-6 flex flex-col justify-center items-center text-center hover:bg-white/5 transition-colors">
          <div className="bg-fuchsia-500/20 p-4 rounded-full mb-4">
            <Users className="w-8 h-8 text-fuchsia-400" />
          </div>
          <h3 className="text-2xl font-bold font-sora text-white">{leaderboard.length}</h3>
          <p className="text-white/50 text-sm">Active Agents</p>
        </GlassCard>

        {/* Full Width Leaderboard List */}
        <div className="col-span-1 md:col-span-2 lg:col-span-4 mt-8">
          <div className="flex items-center justify-between mb-4 px-4">
            <h3 className="text-xl font-bold font-sora text-white">Global Rankings</h3>
            <div className="flex gap-8 text-sm text-white/40 font-mono uppercase tracking-widest mr-8">
              <span className="w-16 text-center">Rank</span>
              <span className="w-48">Agent</span>
              <span className="w-24 text-center">Level</span>
              <span className="w-24 text-right">XP</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {leaderboard.slice(1).map((user, index) => (
              <GlassCard
                key={user.id}
                onClick={() => setSelectedUser(user)}
                className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors group cursor-pointer border-white/5"
              >
                <div className="flex items-center gap-6 flex-1">
                  <div className="flex items-center justify-center w-16 font-mono font-bold text-white/30 group-hover:text-violet-400 transition-colors text-lg">
                    #{index + 2}
                  </div>

                  <div className="flex items-center gap-4 flex-1">
                    <div className={`w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-xs font-bold text-white shadow-lg`}>
                      {user.username.substring(0, 2).toUpperCase()}
                    </div>
                    <p className="font-bold text-base font-sora group-hover:text-violet-300 transition-colors">{user.username}</p>
                  </div>

                  <div className="w-24 text-center">
                    <span className="px-3 py-1 rounded-full bg-white/5 text-xs text-indigo-300 font-mono border border-white/5">
                      Lvl {user.current_level}
                    </span>
                  </div>
                </div>

                <div className="w-24 text-right">
                  <p className="font-mono font-bold text-indigo-400 text-lg">{user.xp.toLocaleString()}</p>
                </div>
              </GlassCard>
            ))}
          </div>
        </div>

      </div>

      {/* USER DETAIL MODAL */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <GlassCard className="w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setSelectedUser(null)}
              className="absolute top-4 right-4 text-white/50 hover:text-white"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center mb-6">
              <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 p-1 mb-4">
                <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-3xl font-bold font-sora">
                  {selectedUser.username.substring(0, 2).toUpperCase()}
                </div>
              </div>
              <h2 className="text-2xl font-bold font-sora">{selectedUser.username}</h2>
              <p className="text-violet-400 font-mono text-sm">Level {selectedUser.current_level} Agent</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white/5 p-4 rounded-xl text-center">
                <p className="text-xs text-white/40 uppercase tracking-widest">Total XP</p>
                <p className="text-xl font-bold">{selectedUser.xp.toLocaleString()}</p>
              </div>
              <div className="bg-white/5 p-4 rounded-xl text-center">
                <p className="text-xs text-white/40 uppercase tracking-widest">Rank</p>
                <p className="text-xl font-bold">#{leaderboard.findIndex(u => u.id === selectedUser.id) + 1}</p>
              </div>
            </div>

            {selectedUser.last_topics && (
              <div className="mb-6">
                <p className="text-xs text-white/40 uppercase tracking-widest mb-2">Recent Neural Activity</p>
                <p className="text-sm text-white/70 italic">"{selectedUser.last_topics.split(',')[0]}..."</p>
              </div>
            )}

            <NeonButton onClick={() => setSelectedUser(null)} className="w-full">
              Close Data Stream
            </NeonButton>
          </GlassCard>
        </div>
      )}
    </div>
  )
}
