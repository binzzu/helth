import { useEffect, useMemo, useState } from 'react'
import { MUSCLE_LABEL } from '../data/exercises'
import { GROUP_COLOR, GROUP_DESC, GROUP_LABEL, exerciseName, makeSessionExercise, routineFromWorkout, useExercises } from '../lib/exercises'
import { KIND_LABEL, formatSets, historyFor, roundWeight, suggestNext, workoutVolume, type Suggestion } from '../lib/progression'
import { put, remove, uid, useCollection } from '../lib/store'
import type { Exercise, GroupType, SessionExercise, SetEntry, Workout } from '../lib/types'
import { ExercisePicker } from './ExercisePicker'
import { NumInput, Sheet, toast } from './ui'

export function SessionEditor({ workout, onClose }: { workout: Workout; onClose: () => void }) {
  const { byId } = useExercises()
  const workouts = useCollection('workout')
  const routines = useCollection('routine')
  const finished = useMemo(() => workouts.filter((w) => w.finishedAt && w.id !== workout.id), [workouts, workout.id])
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'replace'; uid: string } | null>(null)
  const [restEnd, setRestEnd] = useState<number | null>(null)
  const [restSec, setRestSec] = useState(90)
  const [summary, setSummary] = useState(false)
  const [savePreset, setSavePreset] = useState(false)

  const save = (w: Workout) => put('workout', w)
  const setExercises = (fn: (list: SessionExercise[]) => SessionExercise[]) => save({ ...workout, exercises: fn(workout.exercises) })
  const updateEx = (u: string, fn: (e: SessionExercise) => SessionExercise) => setExercises((l) => l.map((e) => (e.uid === u ? fn(e) : e)))

  // 연속으로 같은 groupId인 운동끼리 묶어서 표시
  const groups = useMemo(() => {
    const out: SessionExercise[][] = []
    for (const e of workout.exercises) {
      const last = out[out.length - 1]
      if (last && last[0].groupId === e.groupId) last.push(e)
      else out.push([e])
    }
    return out
  }, [workout.exercises])

  function onPick(ex: Exercise) {
    if (picker?.mode === 'add') {
      setExercises((l) => [...l, makeSessionExercise(ex, { excludeWorkoutId: workout.id })])
      toast(`${ex.name} 추가`)
    } else if (picker?.mode === 'replace') {
      updateEx(picker.uid, (old) => {
        const fresh = makeSessionExercise(ex, { excludeWorkoutId: workout.id, sets: old.sets.filter((s) => !s.drop).length })
        // 이미 완료한 세트는 남기고, 남은 세트를 새 운동 기준으로 교체
        return {
          ...fresh,
          uid: old.uid,
          groupId: old.groupId,
          groupType: old.groupType,
          originalExerciseId: old.originalExerciseId ?? old.exerciseId,
        }
      })
      toast(`${ex.name}(으)로 대체했어요`)
    }
    setPicker(null)
  }

  function onSetDone(e: SessionExercise, group: SessionExercise[]) {
    // 슈퍼/자이언트 세트는 묶음의 마지막 운동을 끝냈을 때만 휴식
    const isLastInGroup = group[group.length - 1].uid === e.uid
    if ((e.groupType === 'superset' || e.groupType === 'giant') && !isLastInGroup) return
    setRestEnd(Date.now() + restSec * 1000)
  }

  function linkNext(e: SessionExercise) {
    const idx = workout.exercises.findIndex((x) => x.uid === e.uid)
    const next = workout.exercises[idx + 1]
    if (!next) return
    const type: GroupType = e.groupType === 'superset' || e.groupType === 'giant' ? e.groupType : 'superset'
    const groupSize = workout.exercises.filter((x) => x.groupId === e.groupId).length + 1
    const finalType: GroupType = groupSize >= 3 ? 'giant' : type
    setExercises((l) =>
      l.map((x) => (x.groupId === e.groupId || x.uid === next.uid || x.groupId === next.groupId ? { ...x, groupId: e.groupId, groupType: finalType } : x)),
    )
  }

  function unlink(e: SessionExercise) {
    setExercises((l) => {
      const rest = l.filter((x) => x.groupId === e.groupId && x.uid !== e.uid)
      return l.map((x) => {
        if (x.uid === e.uid) return { ...x, groupId: uid(), groupType: 'normal' }
        if (rest.length === 1 && x.uid === rest[0].uid) return { ...x, groupType: 'normal' }
        if (rest.length === 2 && rest.some((r) => r.uid === x.uid) && x.groupType === 'giant') return { ...x, groupType: 'superset' }
        return x
      })
    })
  }

  function setGroupType(e: SessionExercise, t: GroupType) {
    const linked = t === 'superset' || t === 'giant'
    const inGroup = workout.exercises.filter((x) => x.groupId === e.groupId).length > 1
    if (!linked && inGroup) {
      // 묶음을 풀고 이 운동만 해당 방식으로
      setExercises((l) =>
        l.map((x) => (x.groupId === e.groupId ? { ...x, groupId: x.uid === e.uid ? x.groupId : uid(), groupType: x.uid === e.uid ? t : 'normal' } : x)),
      )
      return
    }
    if (linked && !inGroup) linkNext({ ...e, groupType: t })
    else updateEx(e.uid, (x) => ({ ...x, groupType: t }))
  }

  function move(e: SessionExercise, dir: -1 | 1) {
    setExercises((l) => {
      const i = l.findIndex((x) => x.uid === e.uid)
      const j = i + dir
      if (j < 0 || j >= l.length) return l
      const c = l.slice()
      ;[c[i], c[j]] = [c[j], c[i]]
      return c
    })
  }

  function finish() {
    save({ ...workout, finishedAt: workout.finishedAt ?? new Date().toISOString() })
    setRestEnd(null)
    setSummary(true)
  }

  const doneSets = workout.exercises.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0)
  const totalSets = workout.exercises.reduce((s, e) => s + e.sets.length, 0)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button className="btn-ghost btn-sm" onClick={onClose}>
          ← 목록
        </button>
        <input
          className="input flex-1 py-2 text-lg font-semibold"
          value={workout.name}
          onChange={(e) => save({ ...workout, name: e.target.value })}
          aria-label="운동 이름"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <input type="date" className="input w-auto py-1 text-xs" value={workout.date} onChange={(e) => save({ ...workout, date: e.target.value })} />
        <span>
          세트 {doneSets}/{totalSets}
        </span>
        <span>· 볼륨 {workoutVolume(workout).toLocaleString()}kg</span>
        {workout.finishedAt && <span className="text-emerald-400">· 완료됨</span>}
        <label className="ml-auto flex items-center gap-1">
          휴식
          <select className="rounded-lg bg-slate-800 px-2 py-1" value={restSec} onChange={(e) => setRestSec(Number(e.target.value))}>
            {[30, 60, 90, 120, 150, 180, 240].map((s) => (
              <option key={s} value={s}>
                {s}초
              </option>
            ))}
          </select>
        </label>
      </div>

      {groups.flatMap((group) => {
        const type = group[0].groupType
        const linked = group.length > 1
        // 키를 운동 uid로 고정해 묶기/해제 시 카드가 다시 마운트되지 않게 평면 목록으로 렌더링
        return group.map((e, gi) => {
          const idx = workout.exercises.findIndex((x) => x.uid === e.uid)
          const hist = historyFor(finished, e.exerciseId)
          const sug = suggestNext(hist, { repMin: e.repMin, repMax: e.repMax, increment: e.increment })
          return (
            <div
              key={e.uid}
              className={linked ? `border-l-4 pl-2 ${gi > 0 ? '-mt-2 pt-2' : ''}` : ''}
              style={linked ? { borderColor: GROUP_COLOR[type] } : undefined}
            >
              {linked && gi === 0 && (
                <div className="mb-1 text-xs font-semibold" style={{ color: GROUP_COLOR[type] }}>
                  {GROUP_LABEL[type]} · {GROUP_DESC[type]}
                </div>
              )}
              <ExerciseCard
                e={e}
                label={linked ? String.fromCharCode(65 + gi) : undefined}
                ex={byId.get(e.exerciseId)}
                original={e.originalExerciseId ? exerciseName(byId, e.originalExerciseId) : undefined}
                last={hist[0]}
                suggestion={sug}
                canLinkNext={idx < workout.exercises.length - 1}
                linked={linked}
                onChange={(fn) => updateEx(e.uid, fn)}
                onReplace={() => setPicker({ mode: 'replace', uid: e.uid })}
                onRemove={() => setExercises((l) => l.filter((x) => x.uid !== e.uid))}
                onMove={(d) => move(e, d)}
                onLinkNext={() => linkNext(e)}
                onUnlink={() => unlink(e)}
                onGroupType={(t) => setGroupType(e, t)}
                onSetDone={() => onSetDone(e, group)}
              />
            </div>
          )
        })
      })}

      <button className="btn-ghost w-full border border-dashed border-slate-700 py-4" onClick={() => setPicker({ mode: 'add' })}>
        + 운동 추가
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => setSavePreset(true)} disabled={workout.exercises.length === 0}>
          💾 프리셋으로 저장
        </button>
        <button className="btn-primary" onClick={finish} disabled={workout.exercises.length === 0}>
          {workout.finishedAt ? '다음 목표 보기' : '✅ 운동 완료'}
        </button>
      </div>
      <button
        className="w-full py-2 text-xs text-slate-500 hover:text-rose-400"
        onClick={() => {
          if (confirm('이 운동 기록을 삭제할까요?')) {
            remove('workout', workout.id)
            onClose()
          }
        }}
      >
        이 운동 기록 삭제
      </button>

      <ExercisePicker
        open={picker != null}
        onClose={() => setPicker(null)}
        onPick={onPick}
        replacing={picker?.mode === 'replace' ? byId.get(workout.exercises.find((x) => x.uid === picker.uid)?.exerciseId ?? '') : undefined}
      />

      {restEnd && <RestTimer end={restEnd} onAdd={(s) => setRestEnd(restEnd + s * 1000)} onClose={() => setRestEnd(null)} />}

      <Sheet open={summary} onClose={() => setSummary(false)} title="운동 완료! 다음 목표">
        <NextTargets workout={workout} workouts={workouts} byId={byId} onDone={() => { setSummary(false); onClose() }} />
      </Sheet>

      <Sheet open={savePreset} onClose={() => setSavePreset(false)} title="프리셋으로 저장">
        <SavePreset
          workout={workout}
          existing={routines.find((r) => r.id === workout.routineId)}
          onDone={() => setSavePreset(false)}
        />
      </Sheet>
    </div>
  )
}

function ExerciseCard({
  e,
  ex,
  label,
  original,
  last,
  suggestion,
  canLinkNext,
  linked,
  onChange,
  onReplace,
  onRemove,
  onMove,
  onLinkNext,
  onUnlink,
  onGroupType,
  onSetDone,
}: {
  e: SessionExercise
  ex: Exercise | undefined
  label?: string
  original?: string
  last?: { date: string; sets: SetEntry[] }
  suggestion: Suggestion
  canLinkNext: boolean
  linked: boolean
  onChange: (fn: (e: SessionExercise) => SessionExercise) => void
  onReplace: () => void
  onRemove: () => void
  onMove: (d: -1 | 1) => void
  onLinkNext: () => void
  onUnlink: () => void
  onGroupType: (t: GroupType) => void
  onSetDone: () => void
}) {
  const [settings, setSettings] = useState(false)
  const setSet = (i: number, patch: Partial<SetEntry>) => onChange((x) => ({ ...x, sets: x.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }))

  function addSet() {
    onChange((x) => {
      const mains = x.sets.filter((s) => !s.drop)
      const lastMain = mains[mains.length - 1]
      let next: SetEntry = { weight: lastMain?.weight ?? null, reps: lastMain?.reps ?? x.repMin, done: false }
      if (x.groupType === 'pyramid' && lastMain?.weight != null) {
        next = { weight: roundWeight(lastMain.weight + (x.increment || 2.5)), reps: Math.max(1, (lastMain.reps ?? x.repMin) - 2), done: false }
      }
      return { ...x, sets: [...x.sets, next] }
    })
  }

  function addDrop(i: number) {
    onChange((x) => {
      const base = x.sets[i]
      const drop: SetEntry = { weight: base.weight != null ? roundWeight(base.weight * 0.8) : null, reps: base.reps, done: false, drop: true }
      const c = x.sets.slice()
      // 해당 세트의 드랍들 뒤에 추가
      let at = i + 1
      while (at < c.length && c[at].drop) at++
      c.splice(at, 0, drop)
      return { ...x, sets: c }
    })
  }

  function applySuggestion() {
    onChange((x) => ({ ...x, sets: suggestion.sets.map((s) => ({ ...s })) }))
  }

  let mainNo = 0
  return (
    <div className="card space-y-3 p-3">
      <div className="flex items-start gap-2">
        {label && <span className="mt-0.5 rounded-md bg-slate-800 px-1.5 text-xs font-bold">{label}</span>}
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{ex?.name ?? '(알 수 없는 운동)'}</div>
          <div className="text-xs text-slate-400">
            {ex && MUSCLE_LABEL[ex.primary]} · 목표 {e.repMin}~{e.repMax}회
            {!linked && e.groupType !== 'normal' && (
              <span className="ml-1 font-semibold" style={{ color: GROUP_COLOR[e.groupType] }}>
                · {GROUP_LABEL[e.groupType]}
              </span>
            )}
            {original && <span className="text-amber-300"> · {original} 대체</span>}
          </div>
        </div>
        <button className="btn-ghost btn-sm" onClick={onReplace} title="다른 운동으로 대체">
          🔁 대체
        </button>
        <button className="btn-ghost btn-sm" onClick={() => setSettings(!settings)} aria-label="운동 설정">
          ⋯
        </button>
      </div>

      {settings && (
        <div className="space-y-3 rounded-xl bg-slate-800/60 p-3">
          <div>
            <div className="label mb-1">세트 방식</div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(GROUP_LABEL) as GroupType[]).map((t) => (
                <button
                  key={t}
                  className={e.groupType === t ? 'chip-on' : 'chip'}
                  onClick={() => onGroupType(t)}
                  disabled={(t === 'superset' || t === 'giant') && !linked && !canLinkNext}
                  title={GROUP_DESC[t]}
                >
                  {GROUP_LABEL[t]}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{GROUP_DESC[e.groupType]}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="label">최소 횟수</span>
              <NumInput value={e.repMin} onChange={(v) => v && onChange((x) => ({ ...x, repMin: v }))} />
            </label>
            <label className="space-y-1">
              <span className="label">최대 횟수</span>
              <NumInput value={e.repMax} onChange={(v) => v && onChange((x) => ({ ...x, repMax: v }))} />
            </label>
            <label className="space-y-1">
              <span className="label">증량(kg)</span>
              <NumInput value={e.increment} onChange={(v) => v != null && onChange((x) => ({ ...x, increment: v }))} />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {canLinkNext && (
              <button className="chip" onClick={onLinkNext}>
                🔗 다음 운동과 묶기
              </button>
            )}
            {linked && (
              <button className="chip" onClick={onUnlink}>
                묶음 해제
              </button>
            )}
            <button className="chip" onClick={() => onMove(-1)}>
              ↑ 위로
            </button>
            <button className="chip" onClick={() => onMove(1)}>
              ↓ 아래로
            </button>
            <button className="chip text-rose-400" onClick={onRemove}>
              삭제
            </button>
          </div>
        </div>
      )}

      <div className="space-y-1 text-xs">
        {last ? (
          <div className="text-slate-400">
            지난번({last.date.slice(5)}): <span className="text-slate-200">{formatSets(last.sets)}</span>
          </div>
        ) : null}
        <div className="flex items-center gap-2 rounded-lg bg-accent/10 px-2 py-1.5 text-accent">
          <span className="shrink-0 font-semibold">📈 {KIND_LABEL[suggestion.kind]}</span>
          <span className="min-w-0 flex-1 text-[11px] text-lime-200/80">{suggestion.message}</span>
          {suggestion.kind !== 'first' && (
            <button className="shrink-0 rounded-md bg-accent px-2 py-0.5 text-[11px] font-semibold text-slate-950" onClick={applySuggestion}>
              적용
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="grid grid-cols-[2.5rem_1fr_1fr_2.75rem_1.5rem] items-center gap-2 px-1 pb-1 text-[11px] text-slate-500">
          <span>세트</span>
          <span className="text-center">kg</span>
          <span className="text-center">회</span>
          <span className="text-center">완료</span>
          <span />
        </div>
        <div className="space-y-1.5">
          {e.sets.map((s, i) => {
            if (!s.drop) mainNo++
            const target = suggestion.sets[i]
            return (
              <div
                key={i}
                className={`grid grid-cols-[2.5rem_1fr_1fr_2.75rem_1.5rem] items-center gap-2 rounded-lg ${s.done ? 'bg-emerald-500/10' : ''}`}
              >
                <span className="text-center text-sm">
                  {s.drop ? (
                    <span className="text-[11px] text-orange-400">↳드랍</span>
                  ) : (
                    <span className="flex flex-col items-center leading-tight">
                      {mainNo}
                      {e.groupType === 'dropset' && (
                        <button className="text-[10px] text-orange-400" onClick={() => addDrop(i)}>
                          +드랍
                        </button>
                      )}
                    </span>
                  )}
                </span>
                <NumInput
                  className="py-2"
                  value={s.weight}
                  placeholder={target?.weight != null ? String(target.weight) : 'kg'}
                  onChange={(v) => setSet(i, { weight: v })}
                  ariaLabel={`${mainNo}세트 무게`}
                />
                <NumInput
                  className="py-2"
                  value={s.reps}
                  placeholder={target?.reps != null ? String(target.reps) : '회'}
                  onChange={(v) => setSet(i, { reps: v })}
                  ariaLabel={`${mainNo}세트 횟수`}
                />
                <button
                  className={`h-10 rounded-lg text-lg font-bold ${s.done ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'}`}
                  aria-label="세트 완료"
                  onClick={() => {
                    const done = !s.done
                    setSet(i, { done, weight: s.weight ?? target?.weight ?? null, reps: s.reps ?? target?.reps ?? null })
                    if (done) onSetDone()
                  }}
                >
                  ✓
                </button>
                <button
                  className="text-slate-600 hover:text-rose-400"
                  aria-label="세트 삭제"
                  onClick={() => onChange((x) => ({ ...x, sets: x.sets.filter((_, j) => j !== i) }))}
                >
                  ✕
                </button>
              </div>
            )
          })}
        </div>
        <button className="mt-2 w-full rounded-lg bg-slate-800 py-2 text-sm text-slate-300 hover:bg-slate-700" onClick={addSet}>
          + 세트 추가
        </button>
      </div>
    </div>
  )
}

function RestTimer({ end, onAdd, onClose }: { end: number; onAdd: (s: number) => void; onClose: () => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  useEffect(() => {
    if (left === 0) {
      navigator.vibrate?.([200, 100, 200])
      const t = setTimeout(onClose, 3000)
      return () => clearTimeout(t)
    }
  }, [left, onClose])
  return (
    <div className="fixed inset-x-0 bottom-20 z-40 mx-auto flex w-[min(92%,28rem)] items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900/95 p-3 shadow-xl backdrop-blur md:bottom-6">
      <span className="text-sm text-slate-400">휴식</span>
      <span className={`flex-1 text-2xl font-bold tabular-nums ${left === 0 ? 'text-accent' : ''}`}>
        {left === 0 ? '다음 세트!' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
      </span>
      <button className="btn-ghost btn-sm" onClick={() => onAdd(30)}>
        +30초
      </button>
      <button className="btn-ghost btn-sm" onClick={onClose}>
        건너뛰기
      </button>
    </div>
  )
}

function NextTargets({ workout, workouts, byId, onDone }: { workout: Workout; workouts: Workout[]; byId: Map<string, Exercise>; onDone: () => void }) {
  const all = workouts.filter((w) => w.finishedAt || w.id === workout.id)
  const seen = new Set<string>()
  const rows = workout.exercises
    .filter((e) => !seen.has(e.exerciseId) && seen.add(e.exerciseId))
    .map((e) => {
      const hist = historyFor(all, e.exerciseId)
      return { e, sug: suggestNext(hist, { repMin: e.repMin, repMax: e.repMax, increment: e.increment }) }
    })
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-400">
        총 볼륨 <b className="text-slate-100">{workoutVolume(workout).toLocaleString()}kg</b>. 오늘 기록을 바탕으로 다음 운동 때 아래 값이 자동으로 채워져요.
      </p>
      <ul className="space-y-2">
        {rows.map(({ e, sug }) => (
          <li key={e.uid} className="rounded-xl bg-slate-800 p-3">
            <div className="flex justify-between text-sm font-semibold">
              <span>{exerciseName(byId, e.exerciseId)}</span>
              <span className="text-accent">{KIND_LABEL[sug.kind]}</span>
            </div>
            <div className="text-xs text-slate-300">{sug.sets.filter((s) => !s.drop).map((s) => `${s.weight ?? '-'}kg×${s.reps}`).join(', ') || '기록된 세트 없음'}</div>
            <div className="text-[11px] text-slate-500">{sug.message}</div>
          </li>
        ))}
      </ul>
      <button className="btn-primary w-full" onClick={onDone}>
        확인
      </button>
    </div>
  )
}

function SavePreset({ workout, existing, onDone }: { workout: Workout; existing?: { id: string; name: string }; onDone: () => void }) {
  const [name, setName] = useState(existing?.name ?? workout.name)
  return (
    <div className="space-y-3">
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="프리셋 이름 (예: 상체 A)" />
      <p className="text-xs text-slate-500">운동 순서, 세트 수, 세트 방식(슈퍼/드랍 등), 목표 반복 범위가 저장돼요. 무게는 매번 지난 기록으로 자동 계산돼요.</p>
      {existing && (
        <button
          className="btn-ghost w-full"
          onClick={() => {
            put('routine', routineFromWorkout(workout, name || existing.name, existing.id))
            toast('프리셋을 업데이트했어요')
            onDone()
          }}
        >
          "{existing.name}" 덮어쓰기
        </button>
      )}
      <button
        className="btn-primary w-full"
        disabled={!name.trim()}
        onClick={() => {
          put('routine', routineFromWorkout(workout, name.trim()))
          toast('새 프리셋을 저장했어요')
          onDone()
        }}
      >
        새 프리셋으로 저장
      </button>
    </div>
  )
}
