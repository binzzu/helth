import { anthropic, cors, json, MODEL, nutrientSchema, parseJsonText, requireUser } from '../_shared/claude.ts'

const schema = {
  type: 'object',
  properties: {
    dishName: { type: 'string', description: '사진 속 음식 전체를 한국어로 짧게' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: '음식 구성요소 이름(한국어)' },
          grams: { type: 'number', description: '추정 중량 g' },
          ...nutrientSchema.properties,
        },
        required: ['name', 'grams', ...nutrientSchema.required],
        additionalProperties: false,
      },
    },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    notes: { type: 'string', description: '추정 근거나 주의사항 한두 문장(한국어)' },
  },
  required: ['dishName', 'items', 'confidence', 'notes'],
  additionalProperties: false,
}

const SYSTEM = `당신은 한국 음식에 밝은 영양사입니다. 사진 속 음식을 식별하고, 각 구성요소의 양(g)을 식기 크기 등을 근거로 추정한 뒤
그 양 기준의 칼로리와 탄수화물·단백질·지방(g)을 계산합니다. 식약처 식품영양성분 데이터베이스 수준의 일반적인 값을 사용하세요.
조리유·소스처럼 보이지 않지만 들어갔을 가능성이 높은 열량도 반영합니다. 음식이 아니면 items를 빈 배열로 하고 notes에 이유를 적습니다.`

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    if (!(await requireUser(req))) return json({ error: '로그인이 필요해요.' }, 401)
    const { image, mediaType, hint } = await req.json()
    if (typeof image !== 'string' || image.length > 8_000_000) return json({ error: '이미지가 없거나 너무 커요.' }, 400)

    const res = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType ?? 'image/jpeg', data: image } },
            { type: 'text', text: hint ? `사용자 메모: ${hint}` : '이 음식을 분석해 주세요.' },
          ],
        },
      ],
    } as never)

    if (res.stop_reason === 'refusal') return json({ error: '이 사진은 분석할 수 없어요.' }, 422)
    return json(parseJsonText(res.content))
  } catch (e) {
    console.error(e)
    return json({ error: e instanceof Error ? e.message : '분석 실패' }, 500)
  }
})
