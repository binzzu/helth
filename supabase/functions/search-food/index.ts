import { anthropic, cors, json, MODEL, nutrientSchema, parseJsonText, requireUser } from '../_shared/claude.ts'

const schema = {
  type: 'object',
  properties: {
    name: { type: 'string', description: '음식 이름(한국어)' },
    per100g: nutrientSchema,
    servingGrams: { type: 'number', description: '일반적인 1회 제공량 g' },
    servingDesc: { type: 'string', description: '1회 제공량 설명 예: 1공기, 1개, 1인분' },
    source: { type: 'string', description: '참고한 출처 이름과 URL' },
  },
  required: ['name', 'per100g', 'servingGrams', 'servingDesc', 'source'],
  additionalProperties: false,
}

const SYSTEM = `당신은 영양성분 조사원입니다. 사용자가 말한 음식(브랜드 제품일 수 있음)의 영양성분을 웹 검색으로 찾으세요.
우선순위: 제조사 공식 영양정보 > 식약처 식품영양성분DB > 신뢰할 만한 영양 데이터베이스.
값은 반드시 100g(또는 100ml) 기준으로 환산하고, 일반적인 1회 제공량도 알려주세요. 최종 답은 JSON 하나만 출력합니다.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    if (!(await requireUser(req))) return json({ error: '로그인이 필요해요.' }, 401)
    const { query } = await req.json()
    if (typeof query !== 'string' || !query.trim() || query.length > 200) return json({ error: '검색어를 확인해 주세요.' }, 400)

    const params = {
      model: MODEL,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      system: SYSTEM,
      tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 3, user_location: { type: 'approximate', country: 'KR' } }],
      messages: [{ role: 'user', content: `음식: ${query.trim()}` }] as unknown[],
    }

    let res = await anthropic.beta.messages.create(params as never)
    // 서버 도구가 길어져 pause_turn으로 끝나면 이어서 진행
    for (let i = 0; i < 3 && res.stop_reason === 'pause_turn'; i++) {
      params.messages = [...params.messages, { role: 'assistant', content: res.content }]
      res = await anthropic.beta.messages.create(params as never)
    }

    if (res.stop_reason === 'refusal') return json({ error: '이 검색은 처리할 수 없어요.' }, 422)
    return json(parseJsonText(res.content))
  } catch (e) {
    console.error(e)
    return json({ error: e instanceof Error ? e.message : '검색 실패' }, 500)
  }
})
