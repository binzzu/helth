export type Sex = 'male' | 'female'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
export type Goal = 'cut' | 'maintain' | 'leanbulk' | 'bulk'

export interface MacroPct {
  carb: number
  protein: number
  fat: number
}

export interface Profile {
  id: string
  sex: Sex
  age: number
  heightCm: number
  weightKg: number
  activity: Activity
  goal: Goal
  /** null = 목표에 맞는 추천 비율 사용 */
  macroPct: MacroPct | null
  /** null = 자동 계산한 목표 칼로리 사용 */
  calorieOverride: number | null
  updatedAt: string
}

export interface Nutrients {
  kcal: number
  carb: number
  protein: number
  fat: number
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export interface MealEntry extends Nutrients {
  id: string
  date: string // YYYY-MM-DD
  meal: MealType
  name: string
  grams: number
  source: 'photo' | 'search' | 'web' | 'manual'
  thumb?: string // 작은 JPEG data URL
  createdAt: string
}

/** 100g 기준 영양성분 (검색 결과 캐시 / 내장 DB 공통) */
export interface FoodInfo {
  id: string
  name: string
  per100g: Nutrients
  servingGrams: number
  servingDesc: string
  source: 'db' | 'web' | 'custom'
  sourceNote?: string
  updatedAt?: string
}

export interface WeightLog {
  id: string
  date: string
  weightKg: number
}

export type Muscle =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'forearms'
  | 'cardio'

export type Equipment = 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'kettlebell' | 'band' | 'other'

export interface Exercise {
  id: string
  name: string
  nameEn: string
  primary: Muscle
  secondary: Muscle[]
  equipment: Equipment
  custom?: boolean
}

export type GroupType = 'normal' | 'superset' | 'dropset' | 'giant' | 'pyramid'

export interface SetEntry {
  weight: number | null
  reps: number | null
  done: boolean
  /** 드랍세트의 드랍 부분(직전 세트에 이어서 무게를 낮춰 진행) */
  drop?: boolean
}

export interface SessionExercise {
  uid: string
  exerciseId: string
  /** 대체한 경우 원래 계획된 운동 */
  originalExerciseId?: string
  groupId: string
  groupType: GroupType
  repMin: number
  repMax: number
  increment: number
  sets: SetEntry[]
  note?: string
}

export interface Workout {
  id: string
  date: string
  name: string
  routineId?: string
  exercises: SessionExercise[]
  finishedAt: string | null
  createdAt: string
}

export interface RoutineItem {
  exerciseId: string
  groupId: string
  groupType: GroupType
  sets: number
  repMin: number
  repMax: number
  increment: number
}

export interface Routine {
  id: string
  name: string
  items: RoutineItem[]
  updatedAt: string
}
