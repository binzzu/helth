# 작업 규칙

- 1인 프로젝트입니다. 변경 사항은 PR이나 별도 작업 브랜치 없이 `main`에 바로 커밋하고 push합니다.
- push 전에 `npm test`, `npm run typecheck`, `npm run build`가 통과하는지 확인합니다.
- 사용자에게 보이는 글(UI 문구, README, 커밋 설명 요약 등)은 한국어로 씁니다.

# 프로젝트 개요

운동·식단 기록 PWA (Vite + React + TypeScript + Tailwind v4, Supabase, Claude API). 자세한 구조와 설정 방법은 README.md 참고.

- `src/lib/store.ts` — Supabase `records` 테이블 동기화(Realtime + 오프라인 대기열), Supabase 미설정 시 로컬 모드
- `src/lib/nutrition.ts`, `src/lib/progression.ts` — 칼로리·탄단지 계산, 점진적 과부하 규칙(단위 테스트 있음)
- `supabase/functions/` — Claude 호출 Edge Function(사진 분석, 웹 검색). API 키는 서버 secret에만 둠
