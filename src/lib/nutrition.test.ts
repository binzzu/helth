import { describe, expect, it } from 'vitest'
import { adjustMacroPct, bmr, goalCalories, macroGrams, recommendedMacroPct, scaleNutrients } from './nutrition'

describe('nutrition', () => {
  it('Mifflin-St Jeor BMR', () => {
    expect(bmr('male', 70, 175, 30)).toBeCloseTo(1648.75)
    expect(bmr('female', 55, 160, 25)).toBeCloseTo(1264)
  })

  it('목표별 칼로리', () => {
    const base = { sex: 'male' as const, weightKg: 70, heightCm: 175, age: 30, activity: 'moderate' as const }
    const maintain = goalCalories({ ...base, goal: 'maintain' })
    expect(maintain).toBe(Math.round(1648.75 * 1.55))
    expect(goalCalories({ ...base, goal: 'cut' })).toBe(Math.round(1648.75 * 1.55 * 0.8))
    expect(goalCalories({ ...base, goal: 'bulk' })).toBeGreaterThan(maintain)
  })

  it('추천 비율 합계 100, 단백질은 체중 기반', () => {
    const p = recommendedMacroPct('cut', 70, 2000)
    expect(p.carb + p.protein + p.fat).toBe(100)
    expect(p.protein).toBe(28) // 2.0g*70*4/2000
  })

  it('슬라이더 조정 시 합계 100 유지', () => {
    const next = adjustMacroPct({ carb: 40, protein: 30, fat: 30 }, 'carb', 60)
    expect(next.carb).toBe(60)
    expect(next.protein + next.fat).toBe(40)
    expect(next.protein).toBe(20)
    const z = adjustMacroPct({ carb: 100, protein: 0, fat: 0 }, 'carb', 50)
    expect(z.carb + z.protein + z.fat).toBe(100)
  })

  it('그램 계산', () => {
    expect(macroGrams(2000, { carb: 40, protein: 30, fat: 30 })).toEqual({ carb: 200, protein: 150, fat: 67 })
    expect(scaleNutrients({ kcal: 130, carb: 28, protein: 2.7, fat: 0.3 }, 210).kcal).toBe(273)
  })
})
