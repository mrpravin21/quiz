'use client'
import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import GlassCard from '@/app/components/ui/GlassCard'
import NeonButton from '@/app/components/ui/NeonButton'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      alert(error.message)
      setLoading(false)
    }
    else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-violet-600/20 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-fuchsia-600/20 rounded-full blur-[120px]"></div>

      <GlassCard className="w-full max-w-md p-8 md:p-12 relative z-10">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold font-sora bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-fuchsia-400">
            Welcome Back
          </h1>
          <p className="text-white/60 font-inter mt-2">Enter the Neural Interface</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-widest pl-1">Identify</label>
            <input
              type="email"
              placeholder="Agent ID (Email)"
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
              onChange={e => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-white/40 uppercase tracking-widest pl-1">Security Key</label>
            <input
              type="password"
              placeholder="Password"
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
              onChange={e => setPassword(e.target.value)}
            />
          </div>

          <NeonButton className="w-full py-4 text-lg">
            {loading ? "AUTHENTICATING..." : "INITIATE SESSION"}
          </NeonButton>
        </form>

        <p className="mt-8 text-center text-white/40 text-sm">
          New to the system? <Link href="/signup" className="text-violet-400 hover:text-violet-300 font-bold transition-colors">Register Identity</Link>
        </p>
      </GlassCard>
    </div>
  )
}