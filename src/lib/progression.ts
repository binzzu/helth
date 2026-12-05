import type { SetEntry, Workout } from './types'

export type ProgressionKind = 'first' | 'increase_weight' | 'increase_reps' | 'deload'

export interface Suggestion {
  kind: ProgressionKind
  sets: SetEntry[]
  message: string
}

export interface Past {
  date: string
  sets: SetEntry[]
}

export const KIND_LABEL: Record<ProgressionKind, string> = {
  first: '첫 기록',
  increase_weight: '무게 증가',
  increase_reps: '횟수 증가',
  deload: '디로드',
}

export function roundWeight(w: number): number {
  return Math.round(w * 2) / 2
}

/** 완료했고 무게·횟수가 입력된 세트만 */
function completed(sets: SetEntry[]): SetEntry[] {
  return sets.filter((s) => s.done && s.reps != null && s.reps > 0 && s.weight != null)
}

/** 메인(드랍이 아닌) 세트 */
function mains(sets: SetEntry[]): SetEntry[] {
  return completed(sets).filter((s) => !s.drop)
}

/** 운동 기록 목록에서 해당 운동의 과거 수행 기록(최근순)을 추출 */
export function historyFor(workouts: Workout[], exerciseId: string, excludeWorkoutId?: string): Past[] {
  return workouts
    .filter((w) => w.id !== excludeWorkoutId)
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
    .flatMap((w) =>
      w.exercises
        .filter((e) => e.exerciseId === exerciseId && completed(e.sets).length > 0)
        .map((e) => ({ date: w.date, sets: e.sets })),
    )
}

export function formatSets(sets: SetEntry[]): string {
  const m = completed(sets)
  if (m.length === 0) return ''
  const weights = new Set(m.map((s) => s.weight))
  if (weights.size === 1) return `${m[0].weight}kg × ${m.map((s) => s.reps).join(', ')}`
  return m.map((s) => `${s.weight}×${s.reps}`).join(', ')
}

/**
 * 더블 프로그레션
 * - 지난번 모든 메인 세트가 목표 반복 상한(repMax) 달성 → 각 세트 무게 +increment, 횟수는 하한(repMin)으로
 * - 2회 연속 하한 미달(같거나 높은 무게) → 무게 10% 감소(디로드)
 * - 그 외 → 같은 무게로 상한에 못 미친 세트 횟수 +1
 * - 맨몸(0kg) 운동은 무게 대신 횟수만 계속 증가
 * - 드랍세트: 메인 세트 기준으로 판단하고, 드랍 세트는 메인 무게 대비 비율을 유지
 */
export function suggestNext(
  history: Past[],
  opts: { repMin: number; repMax: number; increment: number; defaultSets?: number },
): Suggestion {
  const { repMin, repMax, increment } = opts
  const last = history[0]
  const lastMains = last ? mains(last.sets) : []
  if (!last || lastMains.length === 0) {
    const n = opts.defaultSets ?? 3
    return {
      kind: 'first',
      sets: Array.from({ length: n }, () => ({ weight: null, reps: repMin, done: false })),
      message: `처음 하는 운동이에요. ${repMin}~${repMax}회 가능한 무게로 시작하세요.`,
    }
  }

  const lastDone = completed(last.sets)
  const allTop = lastMains.every((s) => (s.reps ?? 0) >= repMax)
  const bodyweight = lastMains.every((s) => (s.weight ?? 0) === 0)

  const prevMains = history[1] ? mains(history[1].sets) : []
  const failedNow = lastMains.some((s) => (s.reps ?? 0) < repMin)
  const failedBefore =
    prevMains.length > 0 &&
    prevMains.some((s) => (s.reps ?? 0) < repMin) &&
    Math.max(...lastMains.map((s) => s.weight ?? 0)) >= Math.max(...prevMains.map((s) => s.weight ?? 0))

  // 메인 세트 무게 대비 드랍 비율을 유지하기 위해 각 드랍 세트의 직전 메인 무게를 기억
  const build = (mapMain: (s: SetEntry) => SetEntry, mapDrop: (s: SetEntry, ratio: number, newMain: number) => SetEntry) => {
    const out: SetEntry[] = []
    let prevMainOld = 0
    let prevMainNew = 0
    for (const s of lastDone) {
      if (!s.drop) {
        const n = mapMain(s)
        prevMainOld = s.weight ?? 0
        prevMainNew = n.weight ?? 0
        out.push({ ...n, done: false })
      } else {
        const ratio = prevMainOld > 0 ? (s.weight ?? 0) / prevMainOld : 1
        out.push({ ...mapDrop(s, ratio, prevMainNew), drop: true, done: false })
      }
    }
    return out
  }

  if (bodyweight) {
    return {
      kind: 'increase_reps',
      sets: build(
        (s) => ({ weight: 0, reps: (s.reps ?? 0) + 1, done: false }),
        (s) => ({ weight: 0, reps: s.reps, done: false }),
      ),
      message: '맨몸 운동: 세트마다 1회씩 더 해보세요.',
    }
  }

  if (failedNow && failedBefore) {
    return {
      kind: 'deload',
      sets: build(
        (s) => ({ weight: roundWeight((s.weight ?? 0) * 0.9), reps: repMin, done: false }),
        (s, ratio, newMain) => ({ weight: roundWeight(newMain * ratio), reps: s.reps, done: false }),
      ),
      message: `2회 연속 ${repMin}회 미달 → 무게를 10% 낮춰 자세와 반복수를 회복하세요.`,
    }
  }

  if (allTop) {
    return {
      kind: 'increase_weight',
      sets: build(
        (s) => ({ weight: roundWeight((s.weight ?? 0) + increment), reps: repMin, done: false }),
        (s, ratio, newMain) => ({ weight: roundWeight(newMain * ratio), reps: s.reps, done: false }),
      ),
      message: `지난번 모든 세트 ${repMax}회 달성! +${increment}kg 올리고 ${repMin}회부터 다시 시작하세요.`,
    }
  }

  return {
    kind: 'increase_reps',
    sets: build(
      (s) => ({ weight: s.weight, reps: Math.min(repMax, (s.reps ?? 0) + 1), done: false }),
      (s) => ({ weight: s.weight, reps: s.reps, done: false }),
    ),
    message: `같은 무게로 세트당 1회 더. 모든 세트 ${repMax}회가 되면 무게를 올립니다.`,
  }
}

export function workoutVolume(w: Workout): number {
  return w.exercises.reduce(
    (sum, e) => sum + completed(e.sets).reduce((s, set) => s + (set.weight ?? 0) * (set.reps ?? 0), 0),
    0,
  )
}
