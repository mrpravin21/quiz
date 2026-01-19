'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Question } from '@/types'
import { calculateProgress } from '@/lib/game-logic'
import { getOrCreateProfile } from '@/lib/getOrCreateProfile'
import GlassCard from '@/app/components/ui/GlassCard'
import NeonButton from '@/app/components/ui/NeonButton'
import { Brain, Clock, Zap, Star, ShieldAlert, Film, Globe, Laptop, MapPin } from 'lucide-react'

const CATEGORIES = [
  { id: 'Movies & Series', icon: Film, bg: 'bg-red-500' },
  { id: 'Technology', icon: Laptop, bg: 'bg-blue-500' },
  { id: 'General Knowledge', icon: Globe, bg: 'bg-green-500' },
  { id: 'Nepal Trivia', icon: MapPin, bg: 'bg-orange-500' },
]

export default function QuizPage() {
  const router = useRouter()

  const [questions, setQuestions] = useState<Question[]>([])
  const [currentStep, setCurrentStep] = useState(0)
  const [score, setScore] = useState(0)
  const [loading, setLoading] = useState(false)
  const [timeLeft, setTimeLeft] = useState(15)
  const [gameEnded, setGameEnded] = useState(false)
  const [results, setResults] = useState({ xp: 0, level: 0, leveledUp: false })
  const [isLocked, setIsLocked] = useState(false)
  const [cooldownMsg, setCooldownMsg] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  // ==========================
  // CHECK AUTH ON MOUNT
  // ==========================
  useEffect(() => {
    async function checkAuth() {
      // 1️⃣ Check auth
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return router.push('/login')

      // 2️⃣ Check Cooldown
      const profile = await getOrCreateProfile(session.user.id)
      if (profile.last_quiz_date) {
        const lastPlayedDate = new Date(profile.last_quiz_date).toDateString()
        const today = new Date().toDateString()
        if (lastPlayedDate === today) {
          setIsLocked(true)
          setCooldownMsg("Neural Link Cooling Down. Refractory period active until next solar cycle.")
        }
      }
    }
    checkAuth()
  }, [router])

  // ==========================
  // START QUIZ
  // ==========================
  const startQuiz = async (category: string) => {
    setSelectedCategory(category)
    setLoading(true)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return;

      const profile = await getOrCreateProfile(session.user.id)

      // 4️⃣ Fetch quiz questions
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userLevel: profile.current_level,
          userId: session.user.id,
          category: category
        })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setQuestions(data)
      setLoading(false)

    } catch (err) {
      console.error('Quiz init error:', err)
      setLoading(false)
      alert("Failed to initialize simulation. Try again.")
    }
  }

  // ==========================
  // TIMER
  // ==========================
  useEffect(() => {
    if (loading || gameEnded || questions.length === 0 || isLocked) return
    if (timeLeft === 0) {
      handleAnswer(-1)
      return
    }
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000)
    return () => clearInterval(timer)
  }, [timeLeft, loading, gameEnded, questions.length, isLocked])

  // ==========================
  // ANSWER HANDLER
  // ==========================
  const handleAnswer = async (index: number) => {
    if (index === questions[currentStep].correctAnswerIndex) {
      setScore(s => s + 1)
    }

    if (currentStep < questions.length - 1) {
      setCurrentStep(s => s + 1)
      setTimeLeft(15)
    } else {
      await finishGame()
    }
  }

  // ==========================
  // FINISH GAME
  // ==========================
  const finishGame = async () => {
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // SAFE profile fetch
    const profile = await getOrCreateProfile(user.id)

    const progress = calculateProgress(
      profile.current_level,
      profile.xp,
      score,
      timeLeft
    )

    const topics = questions
      .map(q => q.question.split(' ').slice(0, 3).join(' '))
      .join(', ')

    const updatedHistory = `${profile.last_topics || ''}, ${topics} (${selectedCategory})`.slice(-300)

    // Update DB
    await supabase
      .from('profiles')
      .update({
        xp: progress.newXP,
        current_level: progress.newLevel,
        last_quiz_date: new Date().toISOString(),
        last_topics: updatedHistory
      })
      .eq('id', user.id)

    // API SYNC
    try {
      await fetch('/api/v1/sync-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          finalScore: score,
          xpGained: progress.earnedXP,
          levelReached: progress.newLevel,
          timestamp: new Date().toISOString()
        })
      });
    } catch (e) {
      console.error("Failed to sync progress", e);
    }

    setResults({
      xp: progress.earnedXP,
      level: progress.newLevel,
      leveledUp: progress.leveledUp
    })

    setGameEnded(true)
    setLoading(false)
  }

  // ==========================
  // UI STATES
  // ==========================
  if (isLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <GlassCard className="max-w-md w-full p-8 text-center border-red-500/30">
          <div className="mx-auto bg-red-500/20 w-16 h-16 rounded-full flex items-center justify-center mb-6">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-orange-400 mb-4 font-sora">
            SYSTEM LOCKED
          </h2>
          <p className="text-gray-400 mb-8 font-inter">
            {cooldownMsg}
          </p>
          <NeonButton variant="secondary" onClick={() => router.push('/dashboard')}>
            Return to Hub
          </NeonButton>
        </GlassCard>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center text-indigo-400 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="font-mono text-sm tracking-widest animate-pulse">CONNECTING TO NEURAL NET...</p>
      </div>
    )
  }

  // LOBBY STATE (No Category Selected)
  if (!selectedCategory) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-extrabold font-sora mb-2 bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-fuchsia-400">
            Select Neural Sector
          </h1>
          <p className="text-white/60">Choose your simulation parameters</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl">
          {CATEGORIES.map((cat) => (
            <GlassCard
              key={cat.id}
              className="p-6 cursor-pointer hover:bg-white/5 transition-all group hover:scale-105"
            >
              <button onClick={() => startQuiz(cat.id)} className="w-full flex items-center text-left gap-6">
                <div className={`p-4 rounded-2xl ${cat.bg} bg-opacity-20 group-hover:bg-opacity-30 transition-all`}>
                  <cat.icon className={`w-8 h-8 text-white`} />
                </div>
                <div>
                  <h3 className="text-xl font-bold font-sora text-white">{cat.id}</h3>
                  <p className="text-sm text-white/40">Initialize Simulation</p>
                </div>
              </button>
            </GlassCard>
          ))}
        </div>
        <NeonButton variant="secondary" onClick={() => router.push('/dashboard')} className="mt-12">
          Return to Dashboard
        </NeonButton>
      </div>
    )
  }

  if (gameEnded) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <GlassCard className="max-w-md w-full p-8 text-center">
          <div className="mb-6 relative">
            <div className="absolute inset-0 bg-violet-500 blur-3xl opacity-20"></div>
            <Zap className="w-16 h-16 text-yellow-400 mx-auto relative z-10" />
          </div>

          <h1 className="text-4xl font-extrabold mb-2 font-sora bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-fuchsia-400">
            SEQUENCE COMPLETE
          </h1>

          <div className="grid grid-cols-2 gap-4 my-8">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">XP Gained</p>
              <p className="text-2xl font-bold text-green-400">+{results.xp}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Current Level</p>
              <p className="text-2xl font-bold text-violet-400">{results.level}</p>
            </div>
          </div>

          <NeonButton
            onClick={() => router.push('/dashboard')}
            className="w-full"
          >
            Return to Dashboard
          </NeonButton>
        </GlassCard>
      </div>
    )
  }

  // ==========================
  // GAME UI
  // ==========================
  return (
    <div className="min-h-screen p-4 md:p-8 flex items-center justify-center">
      <GlassCard className="w-full max-w-3xl p-6 md:p-10 min-h-[500px] flex flex-col relative">
        {/* Progress Bar */}
        <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
          <div
            className="h-full bg-gradient-to-r from-violet-600 to-fuchsia-600 transition-all duration-500"
            style={{ width: `${((currentStep + 1) / questions.length) * 100}%` }}
          />
        </div>

        {/* Header */}
        <div className="flex justify-between items-center mb-8 mt-2">
          <div className="flex items-center gap-2 text-sm font-mono text-gray-400">
            <Brain className="w-4 h-4 text-violet-500" />
            <span>Q {currentStep + 1} / {questions.length}</span>
            <span className="hidden md:inline text-white/20">|</span>
            <span className="hidden md:inline text-violet-300">{selectedCategory}</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
            <Clock className={`w-4 h-4 ${timeLeft < 5 ? 'text-red-500 animate-pulse' : 'text-indigo-400'}`} />
            <span className={`font-mono font-bold ${timeLeft < 5 ? 'text-red-500' : 'text-indigo-400'}`}>
              {timeLeft}s
            </span>
          </div>
        </div>

        {/* Question */}
        <div className="flex-grow flex flex-col justify-center items-center text-center mb-10 relative">
          {/* Decorative Icon */}
          <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 p-4 rounded-full bg-gradient-to-tr from-violet-500/20 to-transparent border border-white/10 blur-xl">
            <div className="w-12 h-12"></div>
          </div>

          {/* AI Hint Icon (Visual Only) */}
          <button className="absolute right-0 top-0 text-violet-400/50 hover:text-violet-400 transition-colors" title="AI Hint">
            <Star className="w-5 h-5" />
          </button>

          <h2 className="text-2xl md:text-3xl font-bold leading-tight font-sora">
            {questions[currentStep].question}
          </h2>
        </div>

        {/* Options */}
        <div className="grid grid-cols-1 gap-4">
          {questions[currentStep].options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleAnswer(i)}
              className="group relative w-full p-5 text-left rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-300 overflow-hidden hover:border-violet-500/50"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-violet-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative flex items-center justify-between">
                <span className="font-medium text-lg">{opt}</span>
                <div className="w-4 h-4 rounded-full border-2 border-white/20 group-hover:border-violet-500 group-hover:bg-violet-500/20 transition-all" />
              </div>
            </button>
          ))}
        </div>
      </GlassCard>
    </div>
  )
}
