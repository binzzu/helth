import { useMemo, useState } from 'react'
import { SessionEditor } from '../components/SessionEditor'
import { ExercisePicker } from '../components/ExercisePicker'
import { NumInput, PageTitle, Sheet, toast } from '../components/ui'
import { defaultIncrement, defaultRepRange } from '../data/exercises'
import { GROUP_COLOR, GROUP_LABEL, exerciseName, useExercises, workoutFromRoutine } from '../lib/exercises'
import { workoutVolume } from '../lib/progression'
import { put, remove, uid, useCollection } from '../lib/store'
import { prettyDate, today } from '../lib/date'
import type { Routine, Workout as W } from '../lib/types'

export default function Workout() {
  const workouts = useCollection('workout')
  const routines = useCollection('routine')
  const { byId } = useExercises()
  const [openId, setOpenId] = useState<string | null>(null)
  const [editRoutine, setEditRoutine] = useState<Routine | null>(null)

  const open = workouts.find((w) => w.id === openId)
  const inProgress = useMemo(() => workouts.filter((w) => !w.finishedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [workouts])
  const history = useMemo(
    () => workouts.filter((w) => w.finishedAt).sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)),
    [workouts],
  )
  const sortedRoutines = useMemo(() => [...routines].sort((a, b) => a.name.localeCompare(b.name, 'ko')), [routines])

  if (open) return <SessionEditor workout={open} onClose={() => setOpenId(null)} />

  function start(w: W) {
    put('workout', w)
    setOpenId(w.id)
  }

  function startEmpty() {
    start({ id: uid(), date: today(), name: `${prettyDate(today()).split(' ·')[0]} 운동`, exercises: [], finishedAt: null, createdAt: new Date().toISOString() })
  }

  return (
    <div className="space-y-4">
      <PageTitle>운동</PageTitle>

      {inProgress.map((w) => (
        <button key={w.id} className="card flex w-full items-center justify-between border-accent/50 text-left" onClick={() => setOpenId(w.id)}>
          <div>
            <div className="text-xs text-accent">진행 중</div>
            <div className="font-semibold">{w.name}</div>
            <div className="text-xs text-slate-400">
              {w.exercises.length}개 운동 · {w.exercises.reduce((s, e) => s + e.sets.filter((x) => x.done).length, 0)}세트 완료
            </div>
          </div>
          <span className="btn-primary">이어하기 →</span>
        </button>
      ))}

      <button className="btn-primary w-full py-4 text-base" onClick={startEmpty}>
        + 빈 운동 시작
      </button>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">프리셋 루틴</h2>
          <button className="btn-ghost btn-sm" onClick={() => setEditRoutine({ id: uid(), name: '', items: [], updatedAt: '' })}>
            + 새 프리셋
          </button>
        </div>
        {sortedRoutines.length === 0 && (
          <p className="card text-sm text-slate-500">운동을 기록한 뒤 "프리셋으로 저장"을 누르거나, 새 프리셋을 만들어 보세요.</p>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {sortedRoutines.map((r) => (
            <div key={r.id} className="card space-y-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold">{r.name}</div>
                  <div className="line-clamp-2 text-xs text-slate-400">{r.items.map((i) => exerciseName(byId, i.exerciseId)).join(' · ')}</div>
                </div>
                <button className="btn-ghost btn-sm" onClick={() => setEditRoutine(r)}>
                  편집
                </button>
              </div>
              <button className="btn-primary w-full" onClick={() => start(workoutFromRoutine(r, byId, today()))}>
                ▶ 이 루틴으로 시작
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">기록</h2>
        {history.length === 0 && <p className="card text-sm text-slate-500">아직 완료한 운동이 없어요.</p>}
        <ul className="space-y-2">
          {history.slice(0, 50).map((w) => (
            <li key={w.id}>
              <button className="card flex w-full items-center justify-between gap-2 p-3 text-left hover:border-slate-700" onClick={() => setOpenId(w.id)}>
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">{prettyDate(w.date)}</div>
                  <div className="font-medium">{w.name}</div>
                  <div className="truncate text-xs text-slate-500">{w.exercises.map((e) => exerciseName(byId, e.exerciseId)).join(', ')}</div>
                </div>
                <div className="shrink-0 text-right text-xs text-slate-400">
                  볼륨
                  <br />
                  <b className="text-slate-200">{workoutVolume(w).toLocaleString()}kg</b>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Sheet open={editRoutine != null} onClose={() => setEditRoutine(null)} title={editRoutine?.name ? `프리셋 편집` : '새 프리셋'}>
        {editRoutine && <RoutineEditor initial={editRoutine} onDone={() => setEditRoutine(null)} />}
      </Sheet>
    </div>
  )
}

function RoutineEditor({ initial, onDone }: { initial: Routine; onDone: () => void }) {
  const { byId } = useExercises()
  const [r, setR] = useState(initial)
  const [picking, setPicking] = useState(false)
  const setItem = (i: number, patch: Partial<Routine['items'][number]>) => setR({ ...r, items: r.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) })
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= r.items.length) return
    const c = r.items.slice()
    ;[c[i], c[j]] = [c[j], c[i]]
    setR({ ...r, items: c })
  }
  const linkedWithPrev = (i: number) => i > 0 && r.items[i - 1].groupId === r.items[i].groupId
  const toggleLink = (i: number) => {
    if (linkedWithPrev(i)) {
      setItem(i, { groupId: uid(), groupType: 'normal' })
    } else {
      const prev = r.items[i - 1]
      const size = r.items.filter((x) => x.groupId === prev.groupId).length + 1
      const t = size >= 3 ? 'giant' : 'superset'
      setR({
        ...r,
        items: r.items.map((it, j) => (it.groupId === prev.groupId || j === i ? { ...it, groupId: prev.groupId, groupType: t } : it)),
      })
    }
  }

  return (
    <div className="space-y-3">
      <input className="input" placeholder="프리셋 이름 (예: 하체 A)" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} />
      <ul className="space-y-2">
        {r.items.map((it, i) => (
          <li key={i} className="space-y-2 rounded-xl border-l-4 bg-slate-800 p-3" style={{ borderColor: GROUP_COLOR[it.groupType] }}>
            {i > 0 && (
              <button className={`text-[11px] ${linkedWithPrev(i) ? 'text-violet-300' : 'text-slate-500'}`} onClick={() => toggleLink(i)}>
                {linkedWithPrev(i) ? '🔗 위 운동과 묶음(슈퍼/자이언트) — 해제' : '🔗 위 운동과 슈퍼세트로 묶기'}
              </button>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{exerciseName(byId, it.exerciseId)}</span>
              <div className="flex gap-1">
                <button className="btn-ghost btn-sm" onClick={() => move(i, -1)} aria-label="위로">
                  ↑
                </button>
                <button className="btn-ghost btn-sm" onClick={() => move(i, 1)} aria-label="아래로">
                  ↓
                </button>
                <button className="btn-ghost btn-sm text-rose-400" onClick={() => setR({ ...r, items: r.items.filter((_, j) => j !== i) })} aria-label="삭제">
                  ✕
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="label">세트</span>
                <NumInput value={it.sets} onChange={(v) => v && setItem(i, { sets: v })} />
              </label>
              <label className="space-y-1">
                <span className="label">최소 회</span>
                <NumInput value={it.repMin} onChange={(v) => v && setItem(i, { repMin: v })} />
              </label>
              <label className="space-y-1">
                <span className="label">최대 회</span>
                <NumInput value={it.repMax} onChange={(v) => v && setItem(i, { repMax: v })} />
              </label>
            </div>
            {!linkedWithPrev(i) && !(r.items[i + 1]?.groupId === it.groupId) && (
              <div className="flex flex-wrap gap-1.5">
                {(['normal', 'dropset', 'pyramid'] as const).map((t) => (
                  <button key={t} className={it.groupType === t ? 'chip-on' : 'chip'} onClick={() => setItem(i, { groupType: t })}>
                    {GROUP_LABEL[t]}
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <button className="btn-ghost w-full border border-dashed border-slate-700" onClick={() => setPicking(true)}>
        + 운동 추가
      </button>
      <div className="grid grid-cols-2 gap-2">
        {initial.updatedAt ? (
          <button
            className="btn-ghost text-rose-400"
            onClick={() => {
              if (confirm('이 프리셋을 삭제할까요?')) {
                remove('routine', r.id)
                onDone()
              }
            }}
          >
            삭제
          </button>
        ) : (
          <button className="btn-ghost" onClick={onDone}>
            취소
          </button>
        )}
        <button
          className="btn-primary"
          disabled={!r.name.trim() || r.items.length === 0}
          onClick={() => {
            put('routine', { ...r, name: r.name.trim(), updatedAt: new Date().toISOString() })
            toast('프리셋을 저장했어요')
            onDone()
          }}
        >
          저장
        </button>
      </div>
      <ExercisePicker
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(ex) => {
          const [repMin, repMax] = defaultRepRange(ex)
          setR({ ...r, items: [...r.items, { exerciseId: ex.id, groupId: uid(), groupType: 'normal', sets: 3, repMin, repMax, increment: defaultIncrement(ex) }] })
          setPicking(false)
        }}
      />
    </div>
  )
}
