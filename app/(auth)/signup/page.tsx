'use client'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import GlassCard from '@/app/components/ui/GlassCard'
import NeonButton from '@/app/components/ui/NeonButton'

export default function SignupPage() {
  const { register, handleSubmit, formState: { errors } } = useForm()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const onSubmit = async (data: any) => {
    setLoading(true)
    setMessage('')

    // Pass extra metadata for our trigger/profiles table
    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          username: data.username,
          age: data.age,
          country: data.country,
          interests: data.interests // Assuming comma-separated string or handling in trigger
        }
      }
    })

    if (error) {
      setMessage(error.message)
    } else {
      if (authData.session) {
        // Auto-login successful
        setMessage("Identity Verified. Redirecting...")
        await supabase.auth.setSession(authData.session)
        window.location.href = '/dashboard'
      } else {
        setMessage("Identity Created. Check communications for verification link.")
      }
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-violet-600/20 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-fuchsia-600/20 rounded-full blur-[120px]"></div>

      <GlassCard className="w-full max-w-lg p-8 md:p-12 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold font-sora bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-fuchsia-400">
            New Agent
          </h1>
          <p className="text-white/60 font-inter mt-2">Initialize your profile to begin</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* USERNAME */}
          <div>
            <input
              {...register("username", { required: "Codename is required" })}
              placeholder="Codename (Username)"
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
            />
            {errors.username && <span className="text-red-400 text-xs ml-2">{String(errors.username.message)}</span>}
          </div>

          {/* DEMOGRAPHICS ROW */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <input
                {...register("age", { required: "Age is required" })}
                type="number"
                placeholder="Age"
                className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
              />
            </div>
            <div>
              <input
                {...register("country", { required: "Origin is required" })}
                placeholder="Country of Origin"
                className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
              />
            </div>
          </div>

          {/* INTERESTS */}
          <div>
            <input
              {...register("interests")}
              placeholder="Primary Interests (e.g. AI, Cybernetics)"
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
            />
          </div>

          {/* EMAIL */}
          <div>
            <input
              {...register("email", { required: true })}
              type="email"
              placeholder="Comms Frequency (Email)"
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
            />
          </div>

          {/* PASSWORD */}
          <div>
            <input
              {...register("password", { required: true, minLength: 6 })}
              type="password"
              placeholder="Security Key (Min 6 chars)"
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl outline-none focus:border-violet-500/50 focus:bg-white/10 transition-all text-white placeholder-white/20 font-mono"
            />
          </div>

          <NeonButton className="w-full py-4 text-lg mt-4">
            {loading ? "INITIALIZING..." : "CREATE IDENTITY"}
          </NeonButton>
        </form>

        {message && <p className="mt-6 text-center font-bold text-violet-400 animate-pulse bg-violet-500/10 p-2 rounded-lg">{message}</p>}

        <p className="mt-6 text-center text-white/40 text-sm">
          Already registered? <Link href="/login" className="text-violet-400 hover:text-violet-300 font-bold transition-colors">Identify Here</Link>
        </p>
      </GlassCard>
    </div>
  )
}