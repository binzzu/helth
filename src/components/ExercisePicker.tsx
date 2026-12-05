import { useMemo, useState } from 'react'
import { EQUIPMENT_LABEL, MUSCLE_LABEL, searchExercises, substitutes } from '../data/exercises'
import { useExercises } from '../lib/exercises'
import { put, uid } from '../lib/store'
import type { Equipment, Exercise, Muscle } from '../lib/types'
import { Sheet } from './ui'

export function ExercisePicker({
  open,
  onClose,
  onPick,
  replacing,
}: {
  open: boolean
  onClose: () => void
  onPick: (e: Exercise) => void
  /** 대체 모드: 이 운동과 비슷한 운동을 먼저 추천 */
  replacing?: Exercise
}) {
  const { list } = useExercises()
  const [q, setQ] = useState('')
  const [muscle, setMuscle] = useState<Muscle | null>(null)
  const [creating, setCreating] = useState(false)

  const subs = useMemo(() => (replacing ? substitutes(list, replacing) : []), [list, replacing])
  const results = useMemo(() => {
    let r = searchExercises(list, q)
    if (muscle) r = r.filter((e) => e.primary === muscle || e.secondary.includes(muscle))
    return r
  }, [list, q, muscle])

  const pick = (e: Exercise) => {
    onPick(e)
    setQ('')
    setMuscle(null)
  }

  return (
    <Sheet open={open} onClose={onClose} title={replacing ? `"${replacing.name}" 대체하기` : '운동 추가'}>
      {creating ? (
        <CreateExercise
          initialName={q}
          onCancel={() => setCreating(false)}
          onCreated={(e) => {
            setCreating(false)
            pick(e)
          }}
        />
      ) : (
        <div className="space-y-3">
          <input className="input" placeholder="운동 검색 (예: 벤치, 스쿼트, 등, 덤벨)" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1">
            <button className={muscle == null ? 'chip-on' : 'chip'} onClick={() => setMuscle(null)}>
              전체
            </button>
            {(Object.keys(MUSCLE_LABEL) as Muscle[]).map((m) => (
              <button key={m} className={muscle === m ? 'chip-on' : 'chip'} onClick={() => setMuscle(m)}>
                {MUSCLE_LABEL[m]}
              </button>
            ))}
          </div>

          {replacing && !q && !muscle && subs.length > 0 && (
            <div>
              <div className="label mb-1">같은 부위 추천 ({MUSCLE_LABEL[replacing.primary]})</div>
              <List items={subs.slice(0, 8)} onPick={pick} highlight />
              <div className="label mb-1 mt-3">전체 운동</div>
            </div>
          )}
          <List items={results} onPick={pick} />
          <button className="btn-ghost w-full" onClick={() => setCreating(true)}>
            + 목록에 없는 운동 직접 만들기
          </button>
        </div>
      )}
    </Sheet>
  )
}

function List({ items, onPick, highlight }: { items: Exercise[]; onPick: (e: Exercise) => void; highlight?: boolean }) {
  if (items.length === 0) return <p className="py-4 text-center text-sm text-slate-500">검색 결과가 없어요</p>
  return (
    <ul className={`divide-y divide-slate-800 rounded-xl ${highlight ? 'bg-accent/5' : ''}`}>
      {items.map((e) => (
        <li key={e.id}>
          <button className="flex w-full items-center justify-between gap-2 px-2 py-2.5 text-left hover:bg-slate-800/50" onClick={() => onPick(e)}>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">
                {e.name} {e.custom && <span className="text-[10px] text-accent">내 운동</span>}
              </div>
              <div className="truncate text-xs text-slate-500">{e.nameEn}</div>
            </div>
            <div className="shrink-0 text-right text-[11px] text-slate-400">
              {MUSCLE_LABEL[e.primary]}
              <br />
              {EQUIPMENT_LABEL[e.equipment]}
            </div>
          </button>
        </li>
      ))}
    </ul>
  )
}

function CreateExercise({ initialName, onCancel, onCreated }: { initialName: string; onCancel: () => void; onCreated: (e: Exercise) => void }) {
  const [name, setName] = useState(initialName)
  const [primary, setPrimary] = useState<Muscle>('chest')
  const [equipment, setEquipment] = useState<Equipment>('machine')
  return (
    <div className="space-y-3">
      <input className="input" placeholder="운동 이름" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="label">주 근육</div>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(MUSCLE_LABEL) as Muscle[]).map((m) => (
          <button key={m} className={primary === m ? 'chip-on' : 'chip'} onClick={() => setPrimary(m)}>
            {MUSCLE_LABEL[m]}
          </button>
        ))}
      </div>
      <div className="label">장비</div>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(EQUIPMENT_LABEL) as Equipment[]).map((m) => (
          <button key={m} className={equipment === m ? 'chip-on' : 'chip'} onClick={() => setEquipment(m)}>
            {EQUIPMENT_LABEL[m]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={onCancel}>
          취소
        </button>
        <button
          className="btn-primary"
          disabled={!name.trim()}
          onClick={() => {
            const e: Exercise = { id: uid(), name: name.trim(), nameEn: '', primary, secondary: [], equipment, custom: true }
            put('exercise', e)
            onCreated(e)
          }}
        >
          만들고 추가
        </button>
      </div>
    </div>
  )
}
