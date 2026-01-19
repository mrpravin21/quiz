'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import GlassCard from '@/app/components/ui/GlassCard'
import NeonButton from '@/app/components/ui/NeonButton'
import { User, Shield, Hash, Mail, Award, Zap } from 'lucide-react'

export default function ProfilePage() {
    const router = useRouter()

    // Mock Data
    const user = {
        name: "Rohan54",
        email: "rohan@example.com",
        role: "Architect",
        level: 42,
        xp: 9850,
        interests: ["React", "AI Agents", "System Design", "Cybersecurity", "UI/UX", "WebGL"]
    }

    return (
        <div className="min-h-screen p-6 md:p-10 flex flex-col items-center">
            <div className="w-full max-w-4xl">
                <header className="flex justify-between items-center mb-10">
                    <h1 className="text-4xl font-extrabold font-sora text-white">Agent Profile</h1>
                    <NeonButton variant="secondary" onClick={() => router.push('/dashboard')}>
                        Back to Dashboard
                    </NeonButton>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

                    {/* Main Profile Card */}
                    <GlassCard className="md:col-span-1 p-8 flex flex-col items-center text-center border-violet-500/30">
                        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 p-1 mb-6 relative">
                            <div className="absolute inset-0 bg-white/20 rounded-full blur-md animate-pulse"></div>
                            <img
                                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`}
                                alt="Avatar"
                                className="w-full h-full rounded-full bg-black relative z-10"
                            />
                            <div className="absolute bottom-0 right-0 bg-green-500 w-6 h-6 rounded-full border-4 border-black z-20"></div>
                        </div>

                        <h2 className="text-2xl font-bold font-sora mb-1">{user.name}</h2>
                        <div className="flex items-center gap-2 text-violet-300 bg-violet-500/10 px-3 py-1 rounded-full text-xs font-mono mb-6 border border-violet-500/20">
                            <Shield className="w-3 h-3" />
                            <span>{user.role}</span>
                        </div>

                        <div className="w-full grid grid-cols-2 gap-4 mb-6">
                            <div className="bg-white/5 rounded-lg p-3">
                                <p className="text-xs text-white/40 uppercase tracking-widest">Level</p>
                                <p className="text-2xl font-bold text-white font-sora">{user.level}</p>
                            </div>
                            <div className="bg-white/5 rounded-lg p-3">
                                <p className="text-xs text-white/40 uppercase tracking-widest">XP</p>
                                <p className="text-2xl font-bold text-white font-sora">{(user.xp / 1000).toFixed(1)}k</p>
                            </div>
                        </div>
                    </GlassCard>

                    {/* Details & Interests */}
                    <GlassCard className="md:col-span-2 p-8 flex flex-col justify-start">
                        <div className="mb-8">
                            <h3 className="text-xl font-bold font-sora mb-6 flex items-center gap-2">
                                <User className="w-5 h-5 text-violet-400" />
                                Valid Identification
                            </h3>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-white/10 p-2 rounded-lg">
                                            <Mail className="w-4 h-4 text-white/70" />
                                        </div>
                                        <div>
                                            <p className="text-sm text-white/40">Email Protocol</p>
                                            <p className="font-mono text-sm">{user.email}</p>
                                        </div>
                                    </div>
                                    <span className="text-xs text-green-400 border border-green-500/30 bg-green-500/10 px-2 py-1 rounded">VERIFIED</span>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold font-sora mb-6 flex items-center gap-2">
                                <Award className="w-5 h-5 text-fuchsia-400" />
                                Skill Matrix
                            </h3>

                            <div className="flex flex-wrap gap-3">
                                {user.interests.map((tag, i) => (
                                    <div
                                        key={i}
                                        className="px-4 py-2 rounded-lg bg-transparent border border-violet-500/50 text-violet-300 text-sm font-medium hover:bg-violet-500/10 hover:shadow-[0_0_15px_rgba(138,43,226,0.3)] transition-all cursor-default flex items-center gap-2"
                                    >
                                        <Hash className="w-3 h-3 opacity-50" />
                                        {tag}
                                    </div>
                                ))}
                                <button className="px-4 py-2 rounded-lg border border-dashed border-white/20 text-white/40 text-sm hover:border-white/40 hover:text-white transition-colors">
                                    + Add Node
                                </button>
                            </div>
                        </div>
                    </GlassCard>
                </div>
            </div>
        </div>
    )
}
