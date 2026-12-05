import { describe, expect, it } from 'vitest'
import { historyFor, suggestNext, type Past } from './progression'
import type { SetEntry, Workout } from './types'

const s = (weight: number, reps: number, drop = false): SetEntry => ({ weight, reps, done: true, drop })
const opts = { repMin: 8, repMax: 12, increment: 2.5 }

describe('suggestNext (더블 프로그레션)', () => {
  it('기록 없으면 first', () => {
    const r = suggestNext([], opts)
    expect(r.kind).toBe('first')
    expect(r.sets).toHaveLength(3)
  })

  it('모든 세트 상한 달성 → 무게 증가, 횟수 하한', () => {
    const r = suggestNext([{ date: 'd', sets: [s(60, 12), s(60, 12), s(60, 12)] }], opts)
    expect(r.kind).toBe('increase_weight')
    expect(r.sets.map((x) => x.weight)).toEqual([62.5, 62.5, 62.5])
    expect(r.sets.map((x) => x.reps)).toEqual([8, 8, 8])
  })

  it('상한 미달 → 같은 무게, 횟수 +1 (상한 초과 안 함)', () => {
    const r = suggestNext([{ date: 'd', sets: [s(60, 12), s(60, 10), s(60, 9)] }], opts)
    expect(r.kind).toBe('increase_reps')
    expect(r.sets.map((x) => x.weight)).toEqual([60, 60, 60])
    expect(r.sets.map((x) => x.reps)).toEqual([12, 11, 10])
  })

  it('2회 연속 하한 미달 → 디로드 10%', () => {
    const h: Past[] = [
      { date: '2', sets: [s(100, 6), s(100, 5)] },
      { date: '1', sets: [s(100, 7), s(100, 6)] },
    ]
    const r = suggestNext(h, opts)
    expect(r.kind).toBe('deload')
    expect(r.sets.map((x) => x.weight)).toEqual([90, 90])
  })

  it('한 번 미달은 디로드 아님', () => {
    const r = suggestNext([{ date: '2', sets: [s(100, 6)] }, { date: '1', sets: [s(95, 10)] }], opts)
    expect(r.kind).toBe('increase_reps')
  })

  it('드랍세트: 메인 기준 판단, 드랍 무게는 비율 유지', () => {
    const r = suggestNext([{ date: 'd', sets: [s(40, 12), s(30, 10, true), s(40, 12), s(30, 8, true)] }], {
      ...opts,
      increment: 4,
    })
    expect(r.kind).toBe('increase_weight')
    expect(r.sets.map((x) => [x.weight, !!x.drop])).toEqual([
      [44, false],
      [33, true],
      [44, false],
      [33, true],
    ])
  })

  it('맨몸 운동은 횟수만 증가', () => {
    const r = suggestNext([{ date: 'd', sets: [s(0, 12), s(0, 12)] }], opts)
    expect(r.kind).toBe('increase_reps')
    expect(r.sets.map((x) => x.reps)).toEqual([13, 13])
  })

  it('미완료 세트는 무시', () => {
    const r = suggestNext([{ date: 'd', sets: [s(60, 12), { weight: 60, reps: 3, done: false }] }], opts)
    expect(r.kind).toBe('increase_weight')
    expect(r.sets).toHaveLength(1)
  })
})

describe('historyFor', () => {
  it('최근순 + 현재 운동 제외', () => {
    const mk = (id: string, date: string, reps: number): Workout => ({
      id,
      date,
      name: '',
      createdAt: date,
      finishedAt: date,
      exercises: [{ uid: 'u', exerciseId: 'bench', groupId: 'g', groupType: 'normal', repMin: 8, repMax: 12, increment: 2.5, sets: [s(60, reps)] }],
    })
    const h = historyFor([mk('a', '2026-01-01', 8), mk('b', '2026-01-03', 10), mk('c', '2026-01-05', 11)], 'bench', 'c')
    expect(h.map((x) => x.date)).toEqual(['2026-01-03', '2026-01-01'])
  })
})
