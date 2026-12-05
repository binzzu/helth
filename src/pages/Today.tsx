import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MacroBar, PageTitle, Ring } from '../components/ui'
import { exerciseName, useExercises } from '../lib/exercises'
import { GOALS, sumNutrients } from '../lib/nutrition'
import { useTargets } from '../lib/profile'
import { workoutVolume } from '../lib/progression'
import { useCollection } from '../lib/store'
import { prettyDate, today } from '../lib/date'

export default function Today() {
  const t = today()
  const meals = useCollection('meal')
  const workouts = useCollection('workout')
  const weights = useCollection('weight')
  const { byId } = useExercises()
  const { kcal, grams, pct, profile, isSet } = useTargets()

  const total = useMemo(() => sumNutrients(meals.filter((m) => m.date === t)), [meals, t])
  const todays = workouts.filter((w) => w.date === t)
  const lastWeight = useMemo(() => [...weights].sort((a, b) => b.date.localeCompare(a.date))[0], [weights])

  return (
    <div className="space-y-4">
      <PageTitle>{prettyDate(t)}</PageTitle>

      {!isSet && (
        <Link to="/profile" className="card block border-accent/40 bg-accent/5">
          <div className="font-semibold text-accent">👋 먼저 내 정보를 입력해 주세요</div>
          <div className="text-sm text-slate-400">키·몸무게·나이·활동량과 목표(다이어트/린매스업/벌크업)를 정하면 칼로리와 탄단지 목표를 계산해 드려요.</div>
        </Link>
      )}

      <section className="card">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <Ring value={total.kcal} target={kcal} />
          <div className="w-full flex-1 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">
                목표 <b className="text-slate-100">{kcal.toLocaleString()}</b> kcal · {GOALS[profile.goal].label}
              </span>
              <span className="text-slate-400">
                섭취 <b className="text-slate-100">{total.kcal.toLocaleString()}</b>
              </span>
            </div>
            <MacroBar label={`탄수화물 (${pct.carb}%)`} value={total.carb} target={grams.carb} color="var(--color-carb)" />
            <MacroBar label={`단백질 (${pct.protein}%)`} value={total.protein} target={grams.protein} color="var(--color-protein)" />
            <MacroBar label={`지방 (${pct.fat}%)`} value={total.fat} target={grams.fat} color="var(--color-fat)" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link to="/diet" className="btn-primary">
            📷 식사 기록
          </Link>
          <Link to="/workout" className="btn-ghost">
            🏋️ 운동 하기
          </Link>
        </div>
      </section>

      <section className="card space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">오늘 운동</h2>
          <Link to="/workout" className="text-sm text-accent">
            운동 탭 →
          </Link>
        </div>
        {todays.length === 0 ? (
          <p className="text-sm text-slate-500">아직 운동 기록이 없어요.</p>
        ) : (
          todays.map((w) => (
            <div key={w.id} className="rounded-xl bg-slate-800 p-3">
              <div className="flex justify-between">
                <span className="font-medium">{w.name}</span>
                <span className={`text-xs ${w.finishedAt ? 'text-emerald-400' : 'text-amber-300'}`}>{w.finishedAt ? '완료' : '진행 중'}</span>
              </div>
              <div className="text-xs text-slate-400">
                {w.exercises.map((e) => exerciseName(byId, e.exerciseId)).join(' · ')}
              </div>
              <div className="text-xs text-slate-500">볼륨 {workoutVolume(w).toLocaleString()}kg</div>
            </div>
          ))
        )}
      </section>

      <section className="card flex items-center justify-between">
        <div>
          <div className="text-sm text-slate-400">최근 체중</div>
          <div className="text-xl font-bold">{lastWeight ? `${lastWeight.weightKg}kg` : `${profile.weightKg}kg`}</div>
          {lastWeight && <div className="text-xs text-slate-500">{lastWeight.date}</div>}
        </div>
        <Link to="/profile" className="btn-ghost btn-sm">
          체중 기록
        </Link>
      </section>
    </div>
  )
}
