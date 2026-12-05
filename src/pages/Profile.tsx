import { useMemo, useState } from 'react'
import { ACTIVITY, GOALS, MACRO_PRESETS, adjustMacroPct, bmr, goalCalories, macroGrams, recommendedMacroPct, tdee } from '../lib/nutrition'
import { saveProfile, useProfile } from '../lib/profile'
import { put, remove, uid, useCollection } from '../lib/store'
import { supabase } from '../lib/supabase'
import { today } from '../lib/date'
import type { Activity, Goal, MacroPct, Profile } from '../lib/types'
import { NumInput, PageTitle, toast } from '../components/ui'

export default function ProfilePage() {
  const { profile } = useProfile()
  const [p, setP] = useState<Profile>(profile)
  const [dirty, setDirty] = useState(false)

  // 다른 기기에서 바뀌면(편집 중이 아닐 때) 반영
  if (!dirty && profile.updatedAt !== p.updatedAt) setP(profile)

  const update = (patch: Partial<Profile>) => {
    setP((cur) => ({ ...cur, ...patch }))
    setDirty(true)
  }

  const auto = goalCalories(p)
  const kcal = p.calorieOverride ?? auto
  const rec = recommendedMacroPct(p.goal, p.weightKg, kcal)
  const pct = p.macroPct ?? rec
  const g = macroGrams(kcal, pct)

  function save() {
    saveProfile(p)
    setDirty(false)
    toast('저장했어요')
  }

  return (
    <div className="space-y-4">
      <PageTitle right={dirty && <button className="btn-primary" onClick={save}>저장</button>}>목표·설정</PageTitle>

      <section className="card space-y-4">
        <h2 className="font-semibold">내 정보</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="space-y-1">
            <span className="label">성별</span>
            <div className="grid grid-cols-2 gap-1">
              {(['male', 'female'] as const).map((s) => (
                <button key={s} className={p.sex === s ? 'chip-on py-2' : 'chip py-2'} onClick={() => update({ sex: s })}>
                  {s === 'male' ? '남' : '여'}
                </button>
              ))}
            </div>
          </label>
          <Field label="나이" value={p.age} onChange={(v) => update({ age: v })} unit="세" />
          <Field label="키" value={p.heightCm} onChange={(v) => update({ heightCm: v })} unit="cm" />
          <Field label="몸무게" value={p.weightKg} onChange={(v) => update({ weightKg: v })} unit="kg" />
        </div>
        <div className="space-y-1">
          <span className="label">활동량</span>
          <div className="grid gap-2 sm:grid-cols-5">
            {(Object.keys(ACTIVITY) as Activity[]).map((a) => (
              <button
                key={a}
                onClick={() => update({ activity: a })}
                className={`rounded-xl border p-2 text-left ${p.activity === a ? 'border-accent bg-accent/10' : 'border-slate-700 bg-slate-800'}`}
              >
                <div className="text-sm font-semibold">{ACTIVITY[a].label}</div>
                <div className="text-[11px] text-slate-400">{ACTIVITY[a].desc}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">목표</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(GOALS) as Goal[]).map((k) => (
            <button
              key={k}
              onClick={() => update({ goal: k, calorieOverride: null })}
              className={`rounded-xl border p-3 text-left ${p.goal === k ? 'border-accent bg-accent/10' : 'border-slate-700 bg-slate-800'}`}
            >
              <div className="font-semibold">{GOALS[k].label}</div>
              <div className="text-[11px] text-slate-400">{GOALS[k].desc}</div>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <Stat label="기초대사량" value={Math.round(bmr(p.sex, p.weightKg, p.heightCm, p.age))} />
          <Stat label="유지 칼로리" value={Math.round(tdee(p))} />
          <Stat label={`${GOALS[p.goal].label} 권장`} value={auto} accent />
        </div>
        <div className="flex items-end gap-2">
          <label className="flex-1 space-y-1">
            <span className="label">목표 칼로리 직접 설정 (비우면 권장값)</span>
            <NumInput value={p.calorieOverride} onChange={(v) => update({ calorieOverride: v && v > 0 ? v : null })} placeholder={String(auto)} />
          </label>
          <div className="pb-3 text-sm text-slate-400">kcal</div>
        </div>
      </section>

      <MacroEditor pct={pct} rec={rec} isCustom={!!p.macroPct} kcal={kcal} grams={g} weightKg={p.weightKg} onChange={(m) => update({ macroPct: m })} />

      {dirty && (
        <button className="btn-primary w-full" onClick={save}>
          저장
        </button>
      )}

      <WeightSection onLogged={(w) => !dirty && saveProfile({ ...profile, weightKg: w })} />

      {supabase && (
        <section className="card flex items-center justify-between">
          <span className="text-sm text-slate-400">계정</span>
          <button className="btn-ghost btn-sm" onClick={() => supabase!.auth.signOut()}>
            로그아웃
          </button>
        </section>
      )}
    </div>
  )
}

function MacroEditor({
  pct,
  rec,
  isCustom,
  kcal,
  grams,
  weightKg,
  onChange,
}: {
  pct: MacroPct
  rec: MacroPct
  isCustom: boolean
  kcal: number
  grams: { carb: number; protein: number; fat: number }
  weightKg: number
  onChange: (m: MacroPct | null) => void
}) {
  const rows = [
    { key: 'carb' as const, label: '탄수화물', color: 'var(--color-carb)', kcalPerG: 4 },
    { key: 'protein' as const, label: '단백질', color: 'var(--color-protein)', kcalPerG: 4 },
    { key: 'fat' as const, label: '지방', color: 'var(--color-fat)', kcalPerG: 9 },
  ]
  const presetId = MACRO_PRESETS.find((m) => m.pct.carb === pct.carb && m.pct.protein === pct.protein && m.pct.fat === pct.fat)?.id
  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">탄단지 비율</h2>
        <span className="text-sm text-slate-400">{kcal.toLocaleString()} kcal 기준</span>
      </div>

      <div className="flex h-3 overflow-hidden rounded-full">
        {rows.map((r) => (
          <div key={r.key} style={{ width: `${pct[r.key]}%`, background: r.color }} />
        ))}
      </div>

      <div className="space-y-1">
        <span className="label">생활 패턴에 맞춰 고르기</span>
        <div className="flex flex-wrap gap-2">
          <button className={!isCustom ? 'chip-on' : 'chip'} onClick={() => onChange(null)}>
            ⭐ 목표 추천 ({rec.carb}/{rec.protein}/{rec.fat})
          </button>
          {MACRO_PRESETS.map((m) => (
            <button key={m.id} className={isCustom && presetId === m.id ? 'chip-on' : 'chip'} onClick={() => onChange(m.pct)} title={m.desc}>
              {m.label} ({m.pct.carb}/{m.pct.protein}/{m.pct.fat})
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          {MACRO_PRESETS.map((m) => `${m.label}: ${m.desc}`).join(' · ')}
        </p>
      </div>

      <div className="space-y-4">
        {rows.map((r) => {
          const diff = pct[r.key] - rec[r.key]
          return (
            <div key={r.key}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span className="font-medium" style={{ color: r.color }}>
                  {r.label}
                </span>
                <span>
                  <b>{pct[r.key]}%</b> · {grams[r.key]}g · {grams[r.key] * r.kcalPerG}kcal
                  {r.key === 'protein' && <span className="text-slate-400"> · {(grams.protein / weightKg).toFixed(1)}g/kg</span>}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                value={pct[r.key]}
                aria-label={`${r.label} 비율`}
                onChange={(e) => onChange(adjustMacroPct(pct, r.key, Number(e.target.value)))}
                className="w-full"
              />
              <div className="text-[11px] text-slate-500">
                추천 {rec[r.key]}%{diff !== 0 && <span className={Math.abs(diff) > 10 ? 'text-amber-400' : ''}> ({diff > 0 ? '+' : ''}{diff}%p)</span>}
              </div>
            </div>
          )
        })}
      </div>
      {pct.protein < rec.protein - 5 && (
        <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-300">
          단백질이 추천보다 낮아요. 근손실을 막으려면 체중 1kg당 1.6g 이상을 권장해요.
        </p>
      )}
    </section>
  )
}

function WeightSection({ onLogged }: { onLogged: (w: number) => void }) {
  const logs = useCollection('weight')
  const sorted = useMemo(() => [...logs].sort((a, b) => a.date.localeCompare(b.date)), [logs])
  const [w, setW] = useState<number | null>(null)
  const [date, setDate] = useState(today())

  function add() {
    if (!w) return
    const existing = logs.find((l) => l.date === date)
    put('weight', { id: existing?.id ?? uid(), date, weightKg: w })
    if (date >= (sorted.at(-1)?.date ?? '')) onLogged(w)
    setW(null)
    toast('체중을 기록했어요')
  }

  return (
    <section className="card space-y-3">
      <h2 className="font-semibold">체중 기록</h2>
      <div className="flex gap-2">
        <input type="date" className="input w-36 shrink-0 px-2 text-sm" value={date} onChange={(e) => setDate(e.target.value)} />
        <NumInput value={w} onChange={setW} placeholder="kg" ariaLabel="체중" />
        <button className="btn-primary shrink-0 whitespace-nowrap" onClick={add}>
          기록
        </button>
      </div>
      <WeightChart data={sorted.slice(-60).map((l) => ({ x: l.date, y: l.weightKg }))} />
      <ul className="max-h-48 divide-y divide-slate-800 overflow-y-auto text-sm">
        {[...sorted].reverse().map((l) => (
          <li key={l.id} className="flex items-center justify-between py-2">
            <span className="text-slate-400">{l.date}</span>
            <span className="flex items-center gap-3">
              <b>{l.weightKg}kg</b>
              <button className="text-slate-500 hover:text-rose-400" onClick={() => remove('weight', l.id)} aria-label="삭제">
                ✕
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function WeightChart({ data }: { data: { x: string; y: number }[] }) {
  if (data.length < 2) return <p className="text-xs text-slate-500">2개 이상 기록하면 그래프가 보여요.</p>
  const W = 600
  const H = 140
  const ys = data.map((d) => d.y)
  const min = Math.min(...ys) - 0.5
  const max = Math.max(...ys) + 0.5
  const pts = data.map((d, i) => [(i / (data.length - 1)) * (W - 20) + 10, H - 10 - ((d.y - min) / (max - min)) * (H - 20)])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--color-accent)" strokeWidth={3} strokeLinejoin="round" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} fill="var(--color-accent)" />
      ))}
      <text x={6} y={14} fill="#94a3b8" fontSize={12}>
        {max.toFixed(1)}
      </text>
      <text x={6} y={H - 2} fill="#94a3b8" fontSize={12}>
        {min.toFixed(1)}
      </text>
    </svg>
  )
}

function Field({ label, value, onChange, unit }: { label: string; value: number; onChange: (v: number) => void; unit: string }) {
  return (
    <label className="space-y-1">
      <span className="label">
        {label} ({unit})
      </span>
      <NumInput value={value} onChange={(v) => v != null && onChange(v)} ariaLabel={label} />
    </label>
  )
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="rounded-xl bg-slate-800 p-2">
      <div className={`text-lg font-bold ${accent ? 'text-accent' : ''}`}>{value.toLocaleString()}</div>
      <div className="text-[11px] text-slate-400">{label}</div>
    </div>
  )
}
