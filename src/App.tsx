import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { startSession, usePending, useSyncStatus } from './lib/store'
import Login from './pages/Login'
import Today from './pages/Today'
import Diet from './pages/Diet'
import Workout from './pages/Workout'
import ProfilePage from './pages/Profile'
import { Toaster } from './components/ui'

const NAV = [
  { to: '/', label: '오늘', icon: '🏠' },
  { to: '/diet', label: '식단', icon: '🍱' },
  { to: '/workout', label: '운동', icon: '🏋️' },
  { to: '/profile', label: '목표·설정', icon: '⚙️' },
]

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)

  useEffect(() => {
    if (!supabase) {
      void startSession(null)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      void startSession(data.session)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      void startSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="grid min-h-dvh place-items-center text-slate-500">불러오는 중…</div>
  if (supabase && !session) return <Login />

  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden md:flex md:w-56 md:flex-col md:gap-1 md:border-r md:border-slate-800 md:p-4 md:sticky md:top-0 md:h-dvh">
        <div className="mb-6 flex items-center gap-2 px-2 text-lg font-bold">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} className="h-8 w-8" alt="" /> 헬스 기록
        </div>
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-slate-800 text-accent' : 'text-slate-300 hover:bg-slate-900'}`
            }
          >
            <span>{n.icon}</span>
            {n.label}
          </NavLink>
        ))}
        <div className="mt-auto">
          <SyncBadge />
        </div>
      </aside>

      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))] md:pb-10">
        <div className="mb-2 flex justify-end md:hidden">
          <SyncBadge />
        </div>
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/diet" element={<Diet />} />
          <Route path="/workout" element={<Workout />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'text-accent' : 'text-slate-400'}`}
          >
            <span className="text-xl leading-none">{n.icon}</span>
            {n.label}
          </NavLink>
        ))}
      </nav>
      <Toaster />
    </div>
  )
}

function SyncBadge() {
  const status = useSyncStatus()
  const pending = usePending()
  const map = {
    local: ['bg-slate-500', '로컬 모드(이 기기에만 저장)'],
    connecting: ['bg-amber-400', '연결 중…'],
    live: ['bg-emerald-400', '실시간 동기화됨'],
    offline: ['bg-rose-500', `오프라인 · 대기 ${pending}건`],
  } as const
  const [color, text] = map[status]
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400" title="동기화 상태">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {text}
      {status === 'live' && pending > 0 ? ` · 전송 ${pending}` : ''}
    </span>
  )
}
