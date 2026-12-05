import { useCollection, put } from './store'
import type { Profile } from './types'
import { activeMacroPct, macroGrams, targetCalories } from './nutrition'

export const PROFILE_ID = '00000000-0000-4000-8000-000000000001'

export const DEFAULT_PROFILE: Profile = {
  id: PROFILE_ID,
  sex: 'male',
  age: 30,
  heightCm: 175,
  weightKg: 70,
  activity: 'moderate',
  goal: 'maintain',
  macroPct: null,
  calorieOverride: null,
  updatedAt: '',
}

export function useProfile(): { profile: Profile; isSet: boolean } {
  const list = useCollection('profile')
  const p = list[0]
  return { profile: p ? { ...DEFAULT_PROFILE, ...p } : DEFAULT_PROFILE, isSet: !!p }
}

export function saveProfile(p: Profile) {
  put('profile', { ...p, id: PROFILE_ID, updatedAt: new Date().toISOString() })
}

export function useTargets() {
  const { profile, isSet } = useProfile()
  const kcal = targetCalories(profile)
  const pct = activeMacroPct(profile)
  return { kcal, pct, grams: macroGrams(kcal, pct), profile, isSet }
}
