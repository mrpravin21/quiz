'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Question } from '@/types'
import GlassCard from '@/app/components/ui/GlassCard'
import NeonButton from '@/app/components/ui/NeonButton'
import { Brain, Clock, Zap, ShieldAlert, Film, Globe, Laptop, MapPin } from 'lucide-react'

const CATEGORIES = [
  { id: 'Movies & Series', icon: Film, bg: 'bg-red-500' },
  { id: 'Technology', icon: Laptop, bg: 'bg-blue-500' },
  { id: 'General Knowledge', icon: Globe, bg: 'bg-green-500' },
  { id: 'Nepal Trivia', icon: MapPin, bg: 'bg-orange-500' },
]

function ICQuizContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const principalId = searchParams.get('principalId')

  const [questions, setQuestions] = useState<Question[]>([])
  const [currentStep, setCurrentStep] = useState(0)
  const [score, setScore] = useState(0)
  const [loading, setLoading] = useState(false)
  const [timeLeft, setTimeLeft] = useState(15)
  const [gameEnded, setGameEnded] = useState(false)
  const [pointsEarned, setPointsEarned] = useState(0)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  // Check if Principal ID is provided
  useEffect(() => {
    if (!principalId) {
      alert('Principal ID required. Please access quiz from NFT project.')
      router.push('/')
    }
  }, [principalId, router])

  // Start quiz session when Principal ID is available
  useEffect(() => {
    if (principalId && !selectedCategory) {
      // Initialize session (optional, but ensures record exists)
      fetch('/api/quiz/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ principalId })
      }).catch(err => console.error('Session init error:', err))
    }
  }, [principalId, selectedCategory])

  // ==========================
  // START QUIZ
  // ==========================
  const startQuiz = async (category: string) => {
    if (!principalId) return
    
    setSelectedCategory(category)
    setLoading(true)

    try {
      // Fetch quiz questions (using default level 5 for IC users)
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userLevel: 5,
          userId: principalId, // Use principal ID as userId for quiz generation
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
    if (loading || gameEnded || questions.length === 0) return
    if (timeLeft === 0) {
      handleAnswer(-1)
      return
    }
    const timer = setInterval(() => setTimeLeft(t => t - 1), 1000)
    return () => clearInterval(timer)
  }, [timeLeft, loading, gameEnded, questions.length])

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
    if (!principalId) return
    
    setLoading(true)

    // Submit score to save points
    try {
      const res = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          principalId,
          score,
          totalQuestions: questions.length
        })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setPointsEarned(data.pointsEarned)
      setGameEnded(true)
      setLoading(false)

    } catch (error) {
      console.error('Error submitting quiz:', error)
      alert('Failed to save points. Please try again.')
      setLoading(false)
    }
  }

  // ==========================
  // UI STATES
  // ==========================
  if (!principalId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <GlassCard className="max-w-md w-full p-8 text-center border-red-500/30">
          <div className="mx-auto bg-red-500/20 w-16 h-16 rounded-full flex items-center justify-center mb-6">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-orange-400 mb-4 font-sora">
            INVALID ACCESS
          </h2>
          <p className="text-gray-400 mb-8 font-inter">
            Principal ID required. Please access quiz from NFT project.
          </p>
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
          <p className="text-xs text-white/40 mt-2 font-mono">Principal: {principalId.substring(0, 12)}...</p>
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
        <NeonButton 
          variant="secondary" 
          onClick={() => window.close()} 
          className="mt-12"
        >
          Return to NFT Project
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
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Score</p>
              <p className="text-2xl font-bold text-green-400">{score}/{questions.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Points Earned</p>
              <p className="text-2xl font-bold text-violet-400">+{pointsEarned}</p>
            </div>
          </div>

          <div className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
            <p className="text-sm text-green-400">
              🎉 You earned {pointsEarned} points! Return to NFT project to claim {pointsEarned} DANG tokens.
            </p>
          </div>

          <NeonButton
            onClick={() => window.close()}
            className="w-full"
          >
            Return to NFT Project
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
          <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 p-4 rounded-full bg-gradient-to-tr from-violet-500/20 to-transparent border border-white/10 blur-xl">
            <div className="w-12 h-12"></div>
          </div>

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

export default function ICQuizPage() {
  return (
    <Suspense fallback={
      <div className="h-screen flex flex-col items-center justify-center text-indigo-400 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
        <p className="font-mono text-sm tracking-widest animate-pulse">LOADING QUIZ...</p>
      </div>
    }>
      <ICQuizContent />
    </Suspense>
  )
}
