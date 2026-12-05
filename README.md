# 헬스 기록 — 운동 & 식단 PWA

휴대폰과 컴퓨터에서 같은 기록을 실시간으로 보는 운동·식단 기록 앱입니다.

## 기능

**식단**
- 📷 음식 사진을 찍으면 Claude가 음식 종류, 양(g), 칼로리, 탄단지를 추정 → 양을 고치면 영양성분이 비례해서 바뀌고, 체크한 항목만 기록
- 🔍 음식 검색: 내장 음식 DB(한식 위주 근사치) + 최근 기록 + 저장한 음식. 없으면 "인터넷에서 찾기"로 Claude가 웹 검색해 100g당 영양성분과 1회 제공량을 찾아 줌(찾은 결과는 저장되어 다음부터 바로 검색됨)
- ✏️ 직접 입력, 끼니별(아침·점심·저녁·간식) 기록, 날짜 이동, 기록 수정/삭제

**목표 칼로리·탄단지**
- 성별·나이·키·몸무게·활동량(5단계)으로 기초대사량(Mifflin-St Jeor)과 유지 칼로리 계산
- 목표: 다이어트(-20%) / 유지 / 린매스업(+7%) / 벌크업(+15%), 목표 칼로리 직접 지정 가능
- 탄단지: 목표·체중 기반 **추천 비율** + 생활 패턴 프리셋(균형·고탄수·저탄수·키토) + 슬라이더로 직접 조절(합계 100% 자동 유지, g·kcal·단백질 g/kg 표시, 추천 대비 차이 표시)
- 체중 기록과 그래프

**운동**
- 운동 검색(약 110개 내장 + 직접 만들기), 부위별 필터
- 세트별 kg·횟수 입력, 완료 체크, 휴식 타이머
- 세트 방식: 일반 / 슈퍼세트 / 드랍세트(+드랍 추가) / 자이언트세트 / 피라미드
- 🔁 **대체** 버튼: 같은 부위 운동을 먼저 추천 → 누르면 그 자리에서 교체(원래 운동 표시)
- **점진적 과부하 자동 조절(더블 프로그레션)** — `src/lib/progression.ts`
  - 지난번 모든 세트가 목표 범위 상한 달성 → 다음엔 무게 +증량단위, 횟수는 하한부터
  - 상한 미달 → 같은 무게로 세트당 +1회
  - 2회 연속 하한 미달 → 무게 10% 디로드
  - 드랍세트는 메인 세트 기준, 드랍 무게는 비율 유지 / 맨몸 운동은 횟수만 증가
  - 운동을 시작하면 이 값으로 세트가 **자동으로 채워지고**, "지난번 기록"과 추천 이유가 함께 보임. 운동 완료 시 다음 목표 요약
- 💾 프리셋(루틴) 저장·편집·불러오기 (운동 순서, 세트 수, 세트 방식, 반복 범위)

**동기화**: 모든 기록은 Supabase에 저장되고 Realtime으로 다른 기기에 즉시 반영됩니다. 오프라인일 때는 기기에 쌓아두었다가 연결되면 자동 전송합니다. 화면 오른쪽 위(PC는 왼쪽 아래)에 동기화 상태가 보입니다.

## 바로 실행 (로컬 모드)

```bash
npm install
npm run dev
```

`.env`가 없으면 **로컬 모드**로 동작합니다. 이 기기 브라우저에만 저장되고, AI 기능은 예시 결과만 보여줍니다.

## Supabase 연결 (동기화 + AI)

1. [supabase.com](https://supabase.com)에서 새 프로젝트 생성
2. `.env.example`을 `.env`로 복사하고 Project Settings → API의 URL과 anon key 입력
3. DB 테이블 생성: SQL Editor에 `supabase/migrations/20261205000000_init.sql` 내용을 붙여 실행 (또는 `supabase db push`)
4. Authentication → Providers에서 Email 사용(기본값). Google 로그인을 쓰려면 Google provider도 설정
5. Authentication → URL Configuration의 Site URL / Redirect URLs에 배포 주소 추가
6. AI 함수 배포 (Supabase CLI 필요):
   ```bash
   supabase link --project-ref <프로젝트ID>
   supabase secrets set ANTHROPIC_API_KEY=<Claude API 키>
   supabase functions deploy analyze-food
   supabase functions deploy search-food
   ```
   기본 모델은 `claude-opus-5-5`입니다. 비용을 줄이려면 `supabase secrets set CLAUDE_MODEL=claude-sonnet-5-5`처럼 바꿀 수 있습니다.
   API 키는 Edge Function 안에만 있고 브라우저로는 전달되지 않으며, 로그인한 사용자만 호출할 수 있습니다.

## 배포

정적 사이트이므로 Vercel, Netlify, Cloudflare Pages 등에 올리면 됩니다.

- 빌드 명령: `npm run build`, 출력 폴더: `dist`
- 환경변수 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 설정
- SPA 라우팅: 모든 경로를 `index.html`로 보내도록 설정(Vercel은 자동, Netlify는 `_redirects`에 `/* /index.html 200`)

휴대폰에서 사이트를 연 뒤 "홈 화면에 추가"하면 앱처럼 쓸 수 있습니다(PWA). 카메라 사용은 HTTPS에서만 됩니다.

## 개발

```bash
npm test          # 칼로리·탄단지 계산, 점진적 과부하 규칙 단위 테스트
npm run typecheck
npm run build
```

구조
- `src/lib/store.ts` — 데이터 저장/동기화(Supabase `records` 테이블 + Realtime + 오프라인 대기열)
- `src/lib/nutrition.ts` — BMR/TDEE/목표 칼로리/탄단지 계산
- `src/lib/progression.ts` — 점진적 과부하 추천
- `src/data/` — 내장 운동·음식 DB
- `src/pages/` — 오늘 / 식단 / 운동 / 목표·설정
- `supabase/functions/` — Claude 호출(사진 분석, 웹 검색)
