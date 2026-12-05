import { supabase } from './supabase'
import type { Nutrients } from './types'

export interface AnalyzedItem extends Nutrients {
  name: string
  grams: number
}

export interface AnalyzeResult {
  dishName: string
  items: AnalyzedItem[]
  confidence: 'high' | 'medium' | 'low'
  notes: string
  demo?: boolean
}

export interface WebFoodResult {
  name: string
  per100g: Nutrients
  servingGrams: number
  servingDesc: string
  source: string
  demo?: boolean
}

export const aiAvailable = !!supabase

async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('AI 기능은 Supabase 연결 후 사용할 수 있어요.')
  const { data, error } = await supabase.functions.invoke(fn, { body })
  if (error) {
    let msg = error.message
    try {
      const ctx = (error as { context?: Response }).context
      if (ctx) msg = (await ctx.json()).error ?? msg
    } catch {
      /* ignore */
    }
    throw new Error(msg)
  }
  return data as T
}

/** 음식 사진 분석. 로컬 모드에서는 데모 결과를 돌려줌 */
export async function analyzeFoodPhoto(base64: string, hint: string): Promise<AnalyzeResult> {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 600))
    return {
      dishName: '데모: 닭가슴살 샐러드와 현미밥',
      confidence: 'low',
      notes: '로컬 모드라 실제 분석이 아닌 예시 결과예요. Supabase와 Claude API 키를 설정하면 실제 사진을 분석합니다.',
      items: [
        { name: '닭가슴살', grams: 120, kcal: 131, carb: 0, protein: 27.6, fat: 1.4 },
        { name: '현미밥', grams: 150, kcal: 225, carb: 48.8, protein: 4.8, fat: 1.5 },
        { name: '샐러드 채소+드레싱', grams: 100, kcal: 80, carb: 6, protein: 1.2, fat: 5.5 },
      ],
      demo: true,
    }
  }
  return invoke<AnalyzeResult>('analyze-food', { image: base64, mediaType: 'image/jpeg', hint })
}

/** 인터넷 검색으로 음식 영양성분 조회 */
export async function searchFoodWeb(query: string): Promise<WebFoodResult> {
  if (!supabase) {
    await new Promise((r) => setTimeout(r, 600))
    return {
      name: `${query} (데모)`,
      per100g: { kcal: 200, carb: 25, protein: 10, fat: 6 },
      servingGrams: 150,
      servingDesc: '1인분',
      source: '로컬 모드 예시 값 — 실제 검색이 아님',
      demo: true,
    }
  }
  return invoke<WebFoodResult>('search-food', { query })
}
