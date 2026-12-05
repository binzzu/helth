import { useMemo, useRef, useState } from 'react'
import { addDays, prettyDate, today } from '../lib/date'
import { put, remove, uid, useCollection } from '../lib/store'
import { useTargets } from '../lib/profile'
import { scaleNutrients, sumNutrients, round1 } from '../lib/nutrition'
import { analyzeFoodPhoto, aiAvailable, searchFoodWeb, type AnalyzedItem, type AnalyzeResult } from '../lib/ai'
import { resizeImage } from '../lib/image'
import { BUILTIN_FOODS } from '../data/foods'
import type { FoodInfo, MealEntry, MealType, Nutrients } from '../lib/types'
import { MacroBar, NumInput, PageTitle, Sheet, toast } from '../components/ui'

export const MEALS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: '아침' },
  { key: 'lunch', label: '점심' },
  { key: 'dinner', label: '저녁' },
  { key: 'snack', label: '간식' },
]

function defaultMeal(): MealType {
  const h = new Date().getHours()
  if (h < 10) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 21) return 'dinner'
  return 'snack'
}

export default function Diet() {
  const [date, setDate] = useState(today())
  const meals = useCollection('meal')
  const { kcal, grams } = useTargets()
  const dayMeals = useMemo(() => meals.filter((m) => m.date === date).sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [meals, date])
  const total = sumNutrients(dayMeals)
  const [adding, setAdding] = useState<MealType | null>(null)
  const [editing, setEditing] = useState<MealEntry | null>(null)

  return (
    <div className="space-y-4">
      <PageTitle
        right={
          <button className="btn-primary" onClick={() => setAdding(defaultMeal())}>
            + 음식 기록
          </button>
        }
      >
        식단
      </PageTitle>

      <div className="flex items-center justify-between">
        <button className="btn-ghost btn-sm" onClick={() => setDate(addDays(date, -1))} aria-label="이전 날">
          ◀
        </button>
        <button className="text-sm font-semibold" onClick={() => setDate(today())}>
          {prettyDate(date)}
        </button>
        <button className="btn-ghost btn-sm" onClick={() => setDate(addDays(date, 1))} aria-label="다음 날">
          ▶
        </button>
      </div>

      <section className="card space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-slate-400">칼로리</span>
          <span>
            <b className="text-xl">{total.kcal.toLocaleString()}</b>
            <span className="text-slate-400"> / {kcal.toLocaleString()} kcal</span>
          </span>
        </div>
        <MacroBar label="칼로리" value={total.kcal} target={kcal} color="var(--color-accent)" unit="kcal" />
        <div className="grid grid-cols-3 gap-3">
          <MacroBar label="탄수" value={total.carb} target={grams.carb} color="var(--color-carb)" />
          <MacroBar label="단백질" value={total.protein} target={grams.protein} color="var(--color-protein)" />
          <MacroBar label="지방" value={total.fat} target={grams.fat} color="var(--color-fat)" />
        </div>
      </section>

      {MEALS.map((m) => {
        const list = dayMeals.filter((x) => x.meal === m.key)
        const sub = sumNutrients(list)
        return (
          <section key={m.key} className="card">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-semibold">
                {m.label} <span className="text-sm font-normal text-slate-400">{sub.kcal} kcal</span>
              </h2>
              <button className="btn-ghost btn-sm" onClick={() => setAdding(m.key)}>
                + 추가
              </button>
            </div>
            {list.length === 0 ? (
              <p className="text-sm text-slate-500">기록 없음</p>
            ) : (
              <ul className="divide-y divide-slate-800">
                {list.map((e) => (
                  <li key={e.id}>
                    <button className="flex w-full items-center gap-3 py-2 text-left" onClick={() => setEditing(e)}>
                      {e.thumb ? (
                        <img src={e.thumb} className="h-10 w-10 rounded-lg object-cover" alt="" />
                      ) : (
                        <div className="grid h-10 w-10 place-items-center rounded-lg bg-slate-800 text-lg">
                          {e.source === 'photo' ? '📷' : e.source === 'web' ? '🌐' : '🍽️'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{e.name}</div>
                        <div className="text-xs text-slate-400">
                          {e.grams}g · 탄 {e.carb} · 단 {e.protein} · 지 {e.fat}
                        </div>
                      </div>
                      <div className="text-sm font-semibold">{e.kcal}</div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}

      <Sheet open={adding != null} onClose={() => setAdding(null)} title="음식 기록">
        {adding && <AddFood date={date} meal={adding} onDone={() => setAdding(null)} />}
      </Sheet>
      <Sheet open={editing != null} onClose={() => setEditing(null)} title="기록 수정">
        {editing && <EditEntry entry={editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </div>
  )
}

function MealPicker({ value, onChange }: { value: MealType; onChange: (m: MealType) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {MEALS.map((m) => (
        <button key={m.key} className={value === m.key ? 'chip-on py-1.5' : 'chip py-1.5'} onClick={() => onChange(m.key)}>
          {m.label}
        </button>
      ))}
    </div>
  )
}

function AddFood({ date, meal: initialMeal, onDone }: { date: string; meal: MealType; onDone: () => void }) {
  const [tab, setTab] = useState<'photo' | 'search' | 'manual'>('photo')
  const [meal, setMeal] = useState(initialMeal)

  function save(entries: Omit<MealEntry, 'id' | 'date' | 'meal' | 'createdAt'>[]) {
    const now = Date.now()
    entries.forEach((e, i) => put('meal', { ...e, id: uid(), date, meal, createdAt: new Date(now + i).toISOString() }))
    toast(`${entries.length}개 기록했어요`)
    onDone()
  }

  return (
    <div className="space-y-4">
      <MealPicker value={meal} onChange={setMeal} />
      <div className="grid grid-cols-3 rounded-xl bg-slate-800 p-1 text-sm">
        {(
          [
            ['photo', '📷 사진 분석'],
            ['search', '🔍 검색'],
            ['manual', '✏️ 직접 입력'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} className={`rounded-lg py-2 ${tab === k ? 'bg-slate-950 font-semibold text-accent' : 'text-slate-400'}`} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'photo' && <PhotoTab onSave={save} />}
      {tab === 'search' && <SearchTab onSave={save} />}
      {tab === 'manual' && <ManualTab onSave={save} />}
    </div>
  )
}

type NewEntry = Omit<MealEntry, 'id' | 'date' | 'meal' | 'createdAt'>

function PhotoTab({ onSave }: { onSave: (e: NewEntry[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ base64: string; dataUrl: string; thumb: string } | null>(null)
  const [hint, setHint] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<AnalyzeResult | null>(null)
  const [items, setItems] = useState<(AnalyzedItem & { on: boolean })[]>([])
  const [error, setError] = useState('')

  async function pick(f: File | undefined) {
    if (!f) return
    setResult(null)
    setError('')
    const big = await resizeImage(f, 1280, 0.85)
    const small = await resizeImage(f, 160, 0.7)
    setPreview({ ...big, thumb: small.dataUrl })
  }

  async function analyze() {
    if (!preview) return
    setBusy(true)
    setError('')
    try {
      const r = await analyzeFoodPhoto(preview.base64, hint)
      setResult(r)
      setItems(r.items.map((i) => ({ ...i, on: true })))
      if (r.items.length === 0) setError(r.notes || '음식을 찾지 못했어요.')
    } catch (e) {
      setError(e instanceof Error ? e.message : '분석 실패')
    } finally {
      setBusy(false)
    }
  }

  function setGrams(i: number, grams: number | null) {
    setItems((cur) =>
      cur.map((it, j) => {
        if (j !== i || !grams || it.grams <= 0) return j === i ? { ...it, grams: grams ?? 0 } : it
        const f = grams / it.grams
        return { ...it, grams, kcal: Math.round(it.kcal * f), carb: round1(it.carb * f), protein: round1(it.protein * f), fat: round1(it.fat * f) }
      }),
    )
  }

  const chosen = items.filter((i) => i.on)
  const total = sumNutrients(chosen)

  return (
    <div className="space-y-3">
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {preview ? (
        <button className="block w-full" onClick={() => fileRef.current?.click()}>
          <img src={preview.dataUrl} className="max-h-64 w-full rounded-2xl object-cover" alt="음식 사진" />
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-primary h-28 flex-col text-base" onClick={() => fileRef.current?.click()}>
            <span className="text-3xl">📷</span>사진 찍기
          </button>
          <button
            className="btn-ghost h-28 flex-col text-base"
            onClick={() => {
              fileRef.current?.removeAttribute('capture')
              fileRef.current?.click()
              setTimeout(() => fileRef.current?.setAttribute('capture', 'environment'), 500)
            }}
          >
            <span className="text-3xl">🖼️</span>앨범에서 선택
          </button>
        </div>
      )}
      {!aiAvailable && <p className="text-xs text-amber-300">로컬 모드: 예시 결과가 표시돼요. Supabase를 연결하면 Claude가 실제로 분석합니다.</p>}
      {preview && !result && (
        <>
          <input className="input" placeholder="메모(선택): 예) 밥 반 공기만 먹음, 소스 없음" value={hint} onChange={(e) => setHint(e.target.value)} />
          <button className="btn-primary w-full" disabled={busy} onClick={analyze}>
            {busy ? 'AI가 분석 중…' : 'AI로 분석하기'}
          </button>
        </>
      )}
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {result && items.length > 0 && (
        <div className="space-y-3">
          <div>
            <div className="font-semibold">{result.dishName}</div>
            <div className="text-xs text-slate-400">
              신뢰도 {{ high: '높음', medium: '보통', low: '낮음' }[result.confidence]} · {result.notes}
            </div>
          </div>
          <p className="text-xs text-slate-500">양(g)을 고치면 영양성분이 비례해서 바뀌어요. 체크 해제하면 기록에서 빠져요.</p>
          {items.map((it, i) => (
            <div key={i} className={`rounded-xl border p-3 ${it.on ? 'border-slate-700' : 'border-slate-800 opacity-50'}`}>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={it.on} onChange={(e) => setItems((c) => c.map((x, j) => (j === i ? { ...x, on: e.target.checked } : x)))} className="h-5 w-5 accent-lime-400" />
                <input className="input flex-1 py-1.5" value={it.name} onChange={(e) => setItems((c) => c.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <NumInput className="w-20 py-1.5" value={it.grams} onChange={(v) => setGrams(i, v)} ariaLabel="g" />
                <span className="text-xs text-slate-400">g</span>
              </div>
              <div className="mt-2 text-xs text-slate-400">
                {it.kcal}kcal · 탄 {it.carb}g · 단 {it.protein}g · 지 {it.fat}g
              </div>
            </div>
          ))}
          <div className="rounded-xl bg-slate-800 p-3 text-sm">
            합계 <b>{total.kcal}kcal</b> · 탄 {total.carb}g · 단 {total.protein}g · 지 {total.fat}g
          </div>
          <button
            className="btn-primary w-full"
            disabled={chosen.length === 0}
            onClick={() =>
              onSave(chosen.map((c) => ({ name: c.name, grams: c.grams, kcal: c.kcal, carb: c.carb, protein: c.protein, fat: c.fat, source: 'photo', thumb: preview?.thumb })))
            }
          >
            {chosen.length}개 기록하기
          </button>
        </div>
      )}
    </div>
  )
}

function SearchTab({ onSave }: { onSave: (e: NewEntry[]) => void }) {
  const cached = useCollection('food')
  const meals = useCollection('meal')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<FoodInfo | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const recents = useMemo(() => {
    const seen = new Set<string>()
    return [...meals]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((m) => m.grams > 0 && !seen.has(m.name) && seen.add(m.name))
      .slice(0, 8)
      .map<FoodInfo>((m) => ({
        id: 'recent-' + m.id,
        name: m.name,
        per100g: { kcal: (m.kcal / m.grams) * 100, carb: (m.carb / m.grams) * 100, protein: (m.protein / m.grams) * 100, fat: (m.fat / m.grams) * 100 },
        servingGrams: m.grams,
        servingDesc: '지난번 양',
        source: 'custom',
        sourceNote: '최근 기록',
      }))
  }, [meals])

  const results = useMemo(() => {
    const t = q.trim().replace(/\s+/g, '')
    const all = [...cached, ...BUILTIN_FOODS]
    if (!t) return [...recents, ...cached.slice(-10).reverse()]
    return all.filter((f) => f.name.replace(/\s+/g, '').includes(t)).slice(0, 30)
  }, [q, cached, recents])

  async function web() {
    setBusy(true)
    setError('')
    try {
      const r = await searchFoodWeb(q.trim())
      const food: FoodInfo = {
        id: uid(),
        name: r.name,
        per100g: r.per100g,
        servingGrams: r.servingGrams,
        servingDesc: r.servingDesc,
        source: 'web',
        sourceNote: r.source,
        updatedAt: new Date().toISOString(),
      }
      if (!r.demo) put('food', food)
      setSelected(food)
    } catch (e) {
      setError(e instanceof Error ? e.message : '검색 실패')
    } finally {
      setBusy(false)
    }
  }

  if (selected) return <AmountPicker food={selected} onBack={() => setSelected(null)} onSave={onSave} />

  return (
    <div className="space-y-3">
      <input className="input" autoFocus placeholder="음식 이름 (예: 닭가슴살, 신라면, 스타벅스 라떼)" value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim() && (
        <button className="btn-ghost w-full" onClick={web} disabled={busy}>
          {busy ? '인터넷에서 찾는 중…' : `🌐 인터넷에서 "${q.trim()}" 영양성분 찾기`}
        </button>
      )}
      {error && <p className="text-sm text-rose-400">{error}</p>}
      {!q.trim() && results.length > 0 && <div className="label">최근·저장한 음식</div>}
      <ul className="divide-y divide-slate-800">
        {results.map((f) => (
          <li key={f.id}>
            <button className="flex w-full items-center justify-between gap-3 py-2.5 text-left" onClick={() => setSelected(f)}>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{f.name}</div>
                <div className="truncate text-xs text-slate-500">
                  100g당 {Math.round(f.per100g.kcal)}kcal · {f.sourceNote ?? ''}
                </div>
              </div>
              <span className="text-xs text-slate-400">
                {f.servingDesc} {f.servingGrams}g
              </span>
            </button>
          </li>
        ))}
      </ul>
      {q.trim() && results.length === 0 && <p className="text-sm text-slate-500">내장 DB에 없어요. 위 버튼으로 인터넷에서 찾아보세요.</p>}
    </div>
  )
}

function AmountPicker({ food, onBack, onSave }: { food: FoodInfo; onBack: () => void; onSave: (e: NewEntry[]) => void }) {
  const [grams, setGrams] = useState<number | null>(food.servingGrams)
  const n = scaleNutrients(food.per100g, grams ?? 0)
  return (
    <div className="space-y-3">
      <button className="text-sm text-slate-400" onClick={onBack}>
        ← 검색으로
      </button>
      <div>
        <div className="text-lg font-semibold">{food.name}</div>
        {food.sourceNote && <div className="break-all text-xs text-slate-500">출처: {food.sourceNote}</div>}
      </div>
      <div className="flex flex-wrap gap-2">
        {[0.5, 1, 1.5, 2].map((x) => (
          <button key={x} className={grams === Math.round(food.servingGrams * x) ? 'chip-on' : 'chip'} onClick={() => setGrams(Math.round(food.servingGrams * x))}>
            {food.servingDesc} ×{x}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <NumInput value={grams} onChange={setGrams} ariaLabel="양(g)" />
        <span className="text-slate-400">g</span>
      </div>
      <NutrientSummary n={n} />
      <button
        className="btn-primary w-full"
        disabled={!grams}
        onClick={() => onSave([{ name: food.name, grams: grams!, ...n, source: food.source === 'web' ? 'web' : 'search' }])}
      >
        기록하기
      </button>
    </div>
  )
}

function NutrientSummary({ n }: { n: Nutrients }) {
  return (
    <div className="grid grid-cols-4 gap-2 text-center">
      {(
        [
          ['칼로리', n.kcal, 'kcal', 'var(--color-accent)'],
          ['탄수', n.carb, 'g', 'var(--color-carb)'],
          ['단백질', n.protein, 'g', 'var(--color-protein)'],
          ['지방', n.fat, 'g', 'var(--color-fat)'],
        ] as const
      ).map(([l, v, u, c]) => (
        <div key={l} className="rounded-xl bg-slate-800 p-2">
          <div className="font-bold" style={{ color: c }}>
            {v}
            <span className="text-xs font-normal">{u}</span>
          </div>
          <div className="text-[11px] text-slate-400">{l}</div>
        </div>
      ))}
    </div>
  )
}

function ManualTab({ onSave }: { onSave: (e: NewEntry[]) => void }) {
  const [name, setName] = useState('')
  const [v, setV] = useState({ grams: null as number | null, kcal: null as number | null, carb: null as number | null, protein: null as number | null, fat: null as number | null })
  const field = (k: keyof typeof v, label: string) => (
    <label className="space-y-1">
      <span className="label">{label}</span>
      <NumInput value={v[k]} onChange={(x) => setV({ ...v, [k]: x })} ariaLabel={label} />
    </label>
  )
  return (
    <div className="space-y-3">
      <input className="input" placeholder="음식 이름" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {field('grams', '양(g)')}
        {field('kcal', '칼로리')}
        {field('carb', '탄수(g)')}
        {field('protein', '단백질(g)')}
        {field('fat', '지방(g)')}
      </div>
      <button
        className="btn-primary w-full"
        disabled={!name.trim() || v.kcal == null}
        onClick={() => onSave([{ name: name.trim(), grams: v.grams ?? 0, kcal: v.kcal ?? 0, carb: v.carb ?? 0, protein: v.protein ?? 0, fat: v.fat ?? 0, source: 'manual' }])}
      >
        기록하기
      </button>
    </div>
  )
}

function EditEntry({ entry, onDone }: { entry: MealEntry; onDone: () => void }) {
  const [e, setE] = useState(entry)
  function setGrams(g: number | null) {
    if (!g || entry.grams <= 0) return setE({ ...e, grams: g ?? 0 })
    const f = g / entry.grams
    setE({ ...e, grams: g, kcal: Math.round(entry.kcal * f), carb: round1(entry.carb * f), protein: round1(entry.protein * f), fat: round1(entry.fat * f) })
  }
  return (
    <div className="space-y-3">
      {e.thumb && <img src={e.thumb} className="h-24 w-24 rounded-xl object-cover" alt="" />}
      <input className="input" value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} />
      <MealPicker value={e.meal} onChange={(m) => setE({ ...e, meal: m })} />
      <div className="flex items-center gap-2">
        <NumInput value={e.grams} onChange={setGrams} ariaLabel="양(g)" />
        <span className="text-slate-400">g</span>
      </div>
      <NutrientSummary n={e} />
      <div className="grid grid-cols-2 gap-2">
        <button
          className="btn-ghost text-rose-400"
          onClick={() => {
            remove('meal', e.id)
            onDone()
          }}
        >
          삭제
        </button>
        <button
          className="btn-primary"
          onClick={() => {
            put('meal', e)
            onDone()
          }}
        >
          저장
        </button>
      </div>
    </div>
  )
}
