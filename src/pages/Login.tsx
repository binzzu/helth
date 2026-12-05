import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMsg('')
    const { error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL } })
    setBusy(false)
    if (error) setMsg(error.message)
    else if (mode === 'up') setMsg('가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인하세요.')
  }

  async function google() {
    await supabase?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + import.meta.env.BASE_URL } })
  }

  return (
    <div className="grid min-h-dvh place-items-center p-6">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
        <div className="flex items-center gap-2 text-xl font-bold">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} className="h-9 w-9" alt="" /> 헬스 기록
        </div>
        <p className="text-sm text-slate-400">로그인하면 휴대폰과 컴퓨터에서 같은 기록이 실시간으로 동기화돼요.</p>
        <input className="input" type="email" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input
          className="input"
          type="password"
          placeholder="비밀번호 (6자 이상)"
          value={password}
          minLength={6}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {msg && <p className="text-sm text-amber-300">{msg}</p>}
        <button className="btn-primary w-full" disabled={busy}>
          {mode === 'in' ? '로그인' : '회원가입'}
        </button>
        <button type="button" className="btn-ghost w-full" onClick={google}>
          Google로 계속하기
        </button>
        <button type="button" className="w-full text-sm text-slate-400 underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? '계정이 없나요? 회원가입' : '이미 계정이 있어요. 로그인'}
        </button>
      </form>
    </div>
  )
}
