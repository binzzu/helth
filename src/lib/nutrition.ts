import type { Activity, Goal, MacroPct, Nutrients, Profile, Sex } from './types'

export const ACTIVITY: Record<Activity, { label: string; desc: string; factor: number }> = {
  sedentary: { label: '거의 없음', desc: '앉아서 일하고 운동 안 함', factor: 1.2 },
  light: { label: '가벼움', desc: '주 1~3회 운동', factor: 1.375 },
  moderate: { label: '보통', desc: '주 3~5회 운동', factor: 1.55 },
  active: { label: '많음', desc: '주 6~7회 운동', factor: 1.725 },
  very_active: { label: '매우 많음', desc: '하루 2회 운동 또는 육체노동', factor: 1.9 },
}

export const GOALS: Record<Goal, { label: string; desc: string; adjust: number; proteinPerKg: number; fatPct: number }> = {
  cut: { label: '다이어트', desc: '유지 칼로리 -20%, 근손실 방지 고단백', adjust: -0.2, proteinPerKg: 2.0, fatPct: 25 },
  maintain: { label: '유지', desc: '현재 체중 유지', adjust: 0, proteinPerKg: 1.6, fatPct: 30 },
  leanbulk: { label: '린매스업', desc: '유지 칼로리 +7%, 지방 증가 최소화', adjust: 0.07, proteinPerKg: 1.8, fatPct: 25 },
  bulk: { label: '벌크업', desc: '유지 칼로리 +15%, 탄수 넉넉히', adjust: 0.15, proteinPerKg: 1.6, fatPct: 25 },
}

/** 생활 패턴별 탄단지 비율 프리셋 */
export const MACRO_PRESETS: { id: string; label: string; desc: string; pct: MacroPct }[] = [
  { id: 'balanced', label: '균형', desc: '일반적인 생활, 무난한 비율', pct: { carb: 40, protein: 30, fat: 30 } },
  { id: 'highcarb', label: '고탄수', desc: '운동량 많음·고강도 훈련', pct: { carb: 50, protein: 25, fat: 25 } },
  { id: 'lowcarb', label: '저탄수', desc: '앉아서 일함·식욕 조절', pct: { carb: 25, protein: 40, fat: 35 } },
  { id: 'keto', label: '키토', desc: '탄수 극단적 제한', pct: { carb: 5, protein: 25, fat: 70 } },
]

export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  // Mifflin-St Jeor
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
}

export function tdee(p: Pick<Profile, 'sex' | 'weightKg' | 'heightCm' | 'age' | 'activity'>): number {
  return bmr(p.sex, p.weightKg, p.heightCm, p.age) * ACTIVITY[p.activity].factor
}

export function goalCalories(p: Pick<Profile, 'sex' | 'weightKg' | 'heightCm' | 'age' | 'activity' | 'goal'>): number {
  return Math.round(tdee(p) * (1 + GOALS[p.goal].adjust))
}

export function targetCalories(p: Profile): number {
  return p.calorieOverride ?? goalCalories(p)
}

/** 목표와 체중에 맞춘 추천 탄단지 비율(%) — 합계 100 */
export function recommendedMacroPct(goal: Goal, weightKg: number, kcal: number): MacroPct {
  const g = GOALS[goal]
  let protein = Math.round(((g.proteinPerKg * weightKg * 4) / kcal) * 100)
  protein = clamp(protein, 15, 45)
  const fat = g.fatPct
  const carb = Math.max(0, 100 - protein - fat)
  return { carb, protein, fat }
}

export function activeMacroPct(p: Profile): MacroPct {
  return p.macroPct ?? recommendedMacroPct(p.goal, p.weightKg, targetCalories(p))
}

export function macroGrams(kcal: number, pct: MacroPct): { carb: number; protein: number; fat: number } {
  return {
    carb: Math.round((kcal * pct.carb) / 100 / 4),
    protein: Math.round((kcal * pct.protein) / 100 / 4),
    fat: Math.round((kcal * pct.fat) / 100 / 9),
  }
}

/** 한 항목을 바꾸면 나머지 두 항목을 기존 비율대로 조정해서 합계를 100으로 유지 */
export function adjustMacroPct(pct: MacroPct, key: keyof MacroPct, value: number): MacroPct {
  const v = clamp(Math.round(value), 0, 100)
  const others = (['carb', 'protein', 'fat'] as const).filter((k) => k !== key)
  const rest = 100 - v
  const otherSum = others.reduce((s, k) => s + pct[k], 0)
  const next = { ...pct, [key]: v } as MacroPct
  if (otherSum === 0) {
    next[others[0]] = Math.floor(rest / 2)
    next[others[1]] = rest - Math.floor(rest / 2)
  } else {
    const a = Math.round((pct[others[0]] / otherSum) * rest)
    next[others[0]] = a
    next[others[1]] = rest - a
  }
  return next
}

export function scaleNutrients(per100g: Nutrients, grams: number): Nutrients {
  const f = grams / 100
  return {
    kcal: Math.round(per100g.kcal * f),
    carb: round1(per100g.carb * f),
    protein: round1(per100g.protein * f),
    fat: round1(per100g.fat * f),
  }
}

export function sumNutrients(items: Nutrients[]): Nutrients {
  const s = items.reduce(
    (a, b) => ({ kcal: a.kcal + b.kcal, carb: a.carb + b.carb, protein: a.protein + b.protein, fat: a.fat + b.fat }),
    { kcal: 0, carb: 0, protein: 0, fat: 0 },
  )
  return { kcal: Math.round(s.kcal), carb: round1(s.carb), protein: round1(s.protein), fat: round1(s.fat) }
}

export const round1 = (n: number) => Math.round(n * 10) / 10
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
