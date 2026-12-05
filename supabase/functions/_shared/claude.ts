// Supabase Edge Function(Deno)에서 Claude API 호출 공통 코드
import Anthropic from 'npm:@anthropic-ai/sdk'
import { createClient } from 'npm:@supabase/supabase-js@2'

export const MODEL = Deno.env.get('CLAUDE_MODEL') ?? 'claude-opus-5-5'

export const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') })

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

/** 로그인한 사용자만 AI 기능을 쓰게 함 (API 비용 보호) */
export async function requireUser(req: Request): Promise<boolean> {
  const auth = req.headers.get('Authorization')
  if (!auth) return false
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  })
  const { data } = await sb.auth.getUser()
  return !!data.user
}

export const nutrientSchema = {
  type: 'object',
  properties: {
    kcal: { type: 'number' },
    carb: { type: 'number', description: '탄수화물 g' },
    protein: { type: 'number', description: '단백질 g' },
    fat: { type: 'number', description: '지방 g' },
  },
  required: ['kcal', 'carb', 'protein', 'fat'],
  additionalProperties: false,
}

/** 응답의 마지막 text 블록을 JSON으로 파싱 */
export function parseJsonText(content: Anthropic.Beta.BetaContentBlock[]): unknown {
  const texts = content.filter((b) => b.type === 'text').map((b) => (b as { text: string }).text)
  const raw = texts.join('').trim()
  try {
    return JSON.parse(raw)
  } catch {
    const m = raw.match(/\{[\s\S]*\}/)
    if (m) return JSON.parse(m[0])
    throw new Error('AI 응답을 해석하지 못했어요.')
  }
}
