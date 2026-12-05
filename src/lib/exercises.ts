import { useMemo } from 'react'
import { BUILTIN_EXERCISES, defaultIncrement, defaultRepRange } from '../data/exercises'
import { historyFor, suggestNext } from './progression'
import { getAll, uid, useCollection } from './store'
import type { Exercise, GroupType, Routine, SessionExercise, Workout } from './types'

export function useExercises() {
  const custom = useCollection('exercise')
  return useMemo(() => {
    const list = [...custom, ...BUILTIN_EXERCISES]
    const byId = new Map(list.map((e) => [e.id, e]))
    return { list, byId }
  }, [custom])
}

export function exerciseName(byId: Map<string, Exercise>, id: string) {
  return byId.get(id)?.name ?? '(삭제된 운동)'
}

/** 새 운동을 세션에 추가할 때: 과거 기록 기반으로 세트 자동 채움 */
export function makeSessionExercise(
  ex: Exercise,
  opts: { groupId?: string; groupType?: GroupType; sets?: number; repMin?: number; repMax?: number; increment?: number; excludeWorkoutId?: string } = {},
): SessionExercise {
  const [dMin, dMax] = defaultRepRange(ex)
  const repMin = opts.repMin ?? dMin
  const repMax = opts.repMax ?? dMax
  const increment = opts.increment ?? defaultIncrement(ex)
  const workouts = getAll('workout').filter((w) => w.finishedAt)
  const hist = historyFor(workouts, ex.id, opts.excludeWorkoutId)
  const sug = suggestNext(hist, { repMin, repMax, increment, defaultSets: opts.sets ?? 3 })
  let sets = sug.sets
  // 프리셋 세트 수가 지난 기록과 다르면 맞춰줌
  if (opts.sets && sug.kind !== 'first') {
    const mains = sets.filter((s) => !s.drop)
    if (mains.length < opts.sets) {
      const last = mains[mains.length - 1]
      sets = [...sets, ...Array.from({ length: opts.sets - mains.length }, () => ({ ...last, done: false }))]
    } else if (mains.length > opts.sets) {
      let count = 0
      sets = sets.filter((s) => (s.drop ? count <= opts.sets! : ++count <= opts.sets!))
    }
  }
  return {
    uid: uid(),
    exerciseId: ex.id,
    groupId: opts.groupId ?? uid(),
    groupType: opts.groupType ?? 'normal',
    repMin,
    repMax,
    increment,
    sets,
  }
}

export function workoutFromRoutine(r: Routine, byId: Map<string, Exercise>, date: string): Workout {
  return {
    id: uid(),
    date,
    name: r.name,
    routineId: r.id,
    createdAt: new Date().toISOString(),
    finishedAt: null,
    exercises: r.items
      .filter((it) => byId.has(it.exerciseId))
      .map((it) =>
        makeSessionExercise(byId.get(it.exerciseId)!, {
          groupId: it.groupId,
          groupType: it.groupType,
          sets: it.sets,
          repMin: it.repMin,
          repMax: it.repMax,
          increment: it.increment,
        }),
      ),
  }
}

export function routineFromWorkout(w: Workout, name: string, id?: string): Routine {
  return {
    id: id ?? uid(),
    name,
    updatedAt: new Date().toISOString(),
    items: w.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      groupId: e.groupId,
      groupType: e.groupType,
      sets: Math.max(1, e.sets.filter((s) => !s.drop).length),
      repMin: e.repMin,
      repMax: e.repMax,
      increment: e.increment,
    })),
  }
}

export const GROUP_LABEL: Record<GroupType, string> = {
  normal: '일반',
  superset: '슈퍼세트',
  dropset: '드랍세트',
  giant: '자이언트세트',
  pyramid: '피라미드',
}

export const GROUP_DESC: Record<GroupType, string> = {
  normal: '한 운동의 세트를 쉬면서 반복',
  superset: '두 운동을 쉬지 않고 번갈아',
  dropset: '실패 지점에서 무게를 낮춰 바로 이어서',
  giant: '3개 이상 운동을 쉬지 않고 연속',
  pyramid: '세트마다 무게↑ 횟수↓',
}

export const GROUP_COLOR: Record<GroupType, string> = {
  normal: '#334155',
  superset: '#a78bfa',
  dropset: '#fb923c',
  giant: '#f472b6',
  pyramid: '#38bdf8',
}
