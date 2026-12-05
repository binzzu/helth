import type { Equipment, Exercise, Muscle } from '../lib/types'

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: '가슴',
  back: '등',
  shoulders: '어깨',
  biceps: '이두',
  triceps: '삼두',
  quads: '대퇴사두',
  hamstrings: '햄스트링',
  glutes: '둔근',
  calves: '종아리',
  abs: '복근',
  forearms: '전완',
  cardio: '유산소',
}

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barbell: '바벨',
  dumbbell: '덤벨',
  machine: '머신',
  cable: '케이블',
  bodyweight: '맨몸',
  kettlebell: '케틀벨',
  band: '밴드',
  other: '기타',
}

type Row = [id: string, name: string, nameEn: string, primary: Muscle, secondary: Muscle[], equipment: Equipment]

const rows: Row[] = [
  // 가슴
  ['bench-press', '바벨 벤치프레스', 'Barbell Bench Press', 'chest', ['triceps', 'shoulders'], 'barbell'],
  ['incline-bench', '인클라인 바벨 벤치프레스', 'Incline Barbell Bench Press', 'chest', ['shoulders', 'triceps'], 'barbell'],
  ['decline-bench', '디클라인 벤치프레스', 'Decline Bench Press', 'chest', ['triceps'], 'barbell'],
  ['db-bench', '덤벨 벤치프레스', 'Dumbbell Bench Press', 'chest', ['triceps', 'shoulders'], 'dumbbell'],
  ['incline-db-bench', '인클라인 덤벨 프레스', 'Incline Dumbbell Press', 'chest', ['shoulders', 'triceps'], 'dumbbell'],
  ['db-fly', '덤벨 플라이', 'Dumbbell Fly', 'chest', [], 'dumbbell'],
  ['incline-db-fly', '인클라인 덤벨 플라이', 'Incline Dumbbell Fly', 'chest', ['shoulders'], 'dumbbell'],
  ['cable-crossover', '케이블 크로스오버', 'Cable Crossover', 'chest', [], 'cable'],
  ['pec-deck', '펙덱 플라이', 'Pec Deck Fly', 'chest', [], 'machine'],
  ['chest-press-machine', '체스트 프레스 머신', 'Chest Press Machine', 'chest', ['triceps'], 'machine'],
  ['incline-chest-press-machine', '인클라인 체스트 프레스 머신', 'Incline Chest Press Machine', 'chest', ['shoulders'], 'machine'],
  ['smith-bench', '스미스머신 벤치프레스', 'Smith Machine Bench Press', 'chest', ['triceps'], 'machine'],
  ['push-up', '푸시업', 'Push-up', 'chest', ['triceps', 'shoulders'], 'bodyweight'],
  ['dips-chest', '딥스(가슴)', 'Chest Dips', 'chest', ['triceps'], 'bodyweight'],
  // 등
  ['deadlift', '데드리프트', 'Deadlift', 'back', ['hamstrings', 'glutes', 'forearms'], 'barbell'],
  ['barbell-row', '바벨 로우', 'Barbell Row', 'back', ['biceps'], 'barbell'],
  ['pendlay-row', '펜들레이 로우', 'Pendlay Row', 'back', ['biceps'], 'barbell'],
  ['t-bar-row', '티바 로우', 'T-Bar Row', 'back', ['biceps'], 'barbell'],
  ['db-row', '원암 덤벨 로우', 'One-Arm Dumbbell Row', 'back', ['biceps'], 'dumbbell'],
  ['pull-up', '풀업', 'Pull-up', 'back', ['biceps'], 'bodyweight'],
  ['chin-up', '친업', 'Chin-up', 'back', ['biceps'], 'bodyweight'],
  ['assisted-pull-up', '어시스트 풀업 머신', 'Assisted Pull-up', 'back', ['biceps'], 'machine'],
  ['lat-pulldown', '랫 풀다운', 'Lat Pulldown', 'back', ['biceps'], 'cable'],
  ['close-grip-pulldown', '클로즈그립 랫 풀다운', 'Close-Grip Lat Pulldown', 'back', ['biceps'], 'cable'],
  ['seated-cable-row', '시티드 케이블 로우', 'Seated Cable Row', 'back', ['biceps'], 'cable'],
  ['straight-arm-pulldown', '스트레이트 암 풀다운', 'Straight-Arm Pulldown', 'back', [], 'cable'],
  ['machine-row', '머신 로우', 'Machine Row', 'back', ['biceps'], 'machine'],
  ['high-row-machine', '하이 로우 머신', 'High Row Machine', 'back', ['biceps'], 'machine'],
  ['back-extension', '백 익스텐션', 'Back Extension', 'back', ['glutes', 'hamstrings'], 'bodyweight'],
  ['rack-pull', '랙 풀', 'Rack Pull', 'back', ['glutes', 'forearms'], 'barbell'],
  // 어깨
  ['ohp', '오버헤드 프레스', 'Overhead Press', 'shoulders', ['triceps'], 'barbell'],
  ['db-shoulder-press', '덤벨 숄더 프레스', 'Dumbbell Shoulder Press', 'shoulders', ['triceps'], 'dumbbell'],
  ['arnold-press', '아놀드 프레스', 'Arnold Press', 'shoulders', ['triceps'], 'dumbbell'],
  ['shoulder-press-machine', '숄더 프레스 머신', 'Shoulder Press Machine', 'shoulders', ['triceps'], 'machine'],
  ['smith-ohp', '스미스머신 숄더 프레스', 'Smith Machine Shoulder Press', 'shoulders', ['triceps'], 'machine'],
  ['lateral-raise', '덤벨 사이드 레터럴 레이즈', 'Dumbbell Lateral Raise', 'shoulders', [], 'dumbbell'],
  ['cable-lateral-raise', '케이블 레터럴 레이즈', 'Cable Lateral Raise', 'shoulders', [], 'cable'],
  ['lateral-raise-machine', '레터럴 레이즈 머신', 'Lateral Raise Machine', 'shoulders', [], 'machine'],
  ['front-raise', '프론트 레이즈', 'Front Raise', 'shoulders', [], 'dumbbell'],
  ['rear-delt-fly', '리어 델트 플라이', 'Rear Delt Fly', 'shoulders', ['back'], 'dumbbell'],
  ['reverse-pec-deck', '리버스 펙덱', 'Reverse Pec Deck', 'shoulders', ['back'], 'machine'],
  ['face-pull', '페이스 풀', 'Face Pull', 'shoulders', ['back'], 'cable'],
  ['upright-row', '업라이트 로우', 'Upright Row', 'shoulders', ['back'], 'barbell'],
  ['shrug', '바벨 슈러그', 'Barbell Shrug', 'back', ['forearms'], 'barbell'],
  ['db-shrug', '덤벨 슈러그', 'Dumbbell Shrug', 'back', ['forearms'], 'dumbbell'],
  // 이두
  ['barbell-curl', '바벨 컬', 'Barbell Curl', 'biceps', ['forearms'], 'barbell'],
  ['ez-curl', '이지바 컬', 'EZ-Bar Curl', 'biceps', ['forearms'], 'barbell'],
  ['db-curl', '덤벨 컬', 'Dumbbell Curl', 'biceps', ['forearms'], 'dumbbell'],
  ['hammer-curl', '해머 컬', 'Hammer Curl', 'biceps', ['forearms'], 'dumbbell'],
  ['incline-db-curl', '인클라인 덤벨 컬', 'Incline Dumbbell Curl', 'biceps', [], 'dumbbell'],
  ['preacher-curl', '프리처 컬', 'Preacher Curl', 'biceps', [], 'barbell'],
  ['concentration-curl', '컨센트레이션 컬', 'Concentration Curl', 'biceps', [], 'dumbbell'],
  ['cable-curl', '케이블 컬', 'Cable Curl', 'biceps', [], 'cable'],
  ['bicep-curl-machine', '바이셉 컬 머신', 'Biceps Curl Machine', 'biceps', [], 'machine'],
  // 삼두
  ['close-grip-bench', '클로즈그립 벤치프레스', 'Close-Grip Bench Press', 'triceps', ['chest'], 'barbell'],
  ['skull-crusher', '라잉 트라이셉스 익스텐션', 'Skull Crusher', 'triceps', [], 'barbell'],
  ['triceps-pushdown', '트라이셉스 푸시다운', 'Triceps Pushdown', 'triceps', [], 'cable'],
  ['rope-pushdown', '로프 푸시다운', 'Rope Pushdown', 'triceps', [], 'cable'],
  ['overhead-triceps-ext', '오버헤드 트라이셉스 익스텐션', 'Overhead Triceps Extension', 'triceps', [], 'dumbbell'],
  ['cable-overhead-ext', '케이블 오버헤드 익스텐션', 'Cable Overhead Extension', 'triceps', [], 'cable'],
  ['db-kickback', '덤벨 킥백', 'Dumbbell Kickback', 'triceps', [], 'dumbbell'],
  ['dips', '딥스(삼두)', 'Triceps Dips', 'triceps', ['chest'], 'bodyweight'],
  ['bench-dips', '벤치 딥스', 'Bench Dips', 'triceps', [], 'bodyweight'],
  ['triceps-machine', '트라이셉스 익스텐션 머신', 'Triceps Extension Machine', 'triceps', [], 'machine'],
  // 하체
  ['squat', '바벨 백스쿼트', 'Barbell Back Squat', 'quads', ['glutes', 'hamstrings'], 'barbell'],
  ['front-squat', '프론트 스쿼트', 'Front Squat', 'quads', ['glutes'], 'barbell'],
  ['smith-squat', '스미스머신 스쿼트', 'Smith Machine Squat', 'quads', ['glutes'], 'machine'],
  ['hack-squat', '핵 스쿼트', 'Hack Squat', 'quads', ['glutes'], 'machine'],
  ['leg-press', '레그 프레스', 'Leg Press', 'quads', ['glutes', 'hamstrings'], 'machine'],
  ['goblet-squat', '고블릿 스쿼트', 'Goblet Squat', 'quads', ['glutes'], 'dumbbell'],
  ['bulgarian-split-squat', '불가리안 스플릿 스쿼트', 'Bulgarian Split Squat', 'quads', ['glutes'], 'dumbbell'],
  ['lunge', '덤벨 런지', 'Dumbbell Lunge', 'quads', ['glutes'], 'dumbbell'],
  ['walking-lunge', '워킹 런지', 'Walking Lunge', 'quads', ['glutes'], 'dumbbell'],
  ['leg-extension', '레그 익스텐션', 'Leg Extension', 'quads', [], 'machine'],
  ['pendulum-squat', '펜듈럼 스쿼트', 'Pendulum Squat', 'quads', ['glutes'], 'machine'],
  ['bodyweight-squat', '맨몸 스쿼트', 'Bodyweight Squat', 'quads', ['glutes'], 'bodyweight'],
  ['rdl', '루마니안 데드리프트', 'Romanian Deadlift', 'hamstrings', ['glutes', 'back'], 'barbell'],
  ['db-rdl', '덤벨 루마니안 데드리프트', 'Dumbbell Romanian Deadlift', 'hamstrings', ['glutes'], 'dumbbell'],
  ['stiff-leg-deadlift', '스티프 레그 데드리프트', 'Stiff-Leg Deadlift', 'hamstrings', ['glutes', 'back'], 'barbell'],
  ['lying-leg-curl', '라잉 레그 컬', 'Lying Leg Curl', 'hamstrings', [], 'machine'],
  ['seated-leg-curl', '시티드 레그 컬', 'Seated Leg Curl', 'hamstrings', [], 'machine'],
  ['good-morning', '굿모닝', 'Good Morning', 'hamstrings', ['back', 'glutes'], 'barbell'],
  ['nordic-curl', '노르딕 햄스트링 컬', 'Nordic Hamstring Curl', 'hamstrings', [], 'bodyweight'],
  ['hip-thrust', '바벨 힙 쓰러스트', 'Barbell Hip Thrust', 'glutes', ['hamstrings'], 'barbell'],
  ['hip-thrust-machine', '힙 쓰러스트 머신', 'Hip Thrust Machine', 'glutes', ['hamstrings'], 'machine'],
  ['glute-bridge', '글루트 브릿지', 'Glute Bridge', 'glutes', ['hamstrings'], 'bodyweight'],
  ['cable-kickback', '케이블 킥백', 'Cable Glute Kickback', 'glutes', [], 'cable'],
  ['hip-abduction', '힙 어브덕션 머신', 'Hip Abduction Machine', 'glutes', [], 'machine'],
  ['hip-adduction', '힙 어덕션 머신', 'Hip Adduction Machine', 'quads', [], 'machine'],
  ['sumo-deadlift', '스모 데드리프트', 'Sumo Deadlift', 'glutes', ['quads', 'back', 'hamstrings'], 'barbell'],
  ['kb-swing', '케틀벨 스윙', 'Kettlebell Swing', 'glutes', ['hamstrings', 'back'], 'kettlebell'],
  ['standing-calf-raise', '스탠딩 카프 레이즈', 'Standing Calf Raise', 'calves', [], 'machine'],
  ['seated-calf-raise', '시티드 카프 레이즈', 'Seated Calf Raise', 'calves', [], 'machine'],
  ['leg-press-calf-raise', '레그프레스 카프 레이즈', 'Leg Press Calf Raise', 'calves', [], 'machine'],
  ['db-calf-raise', '덤벨 카프 레이즈', 'Dumbbell Calf Raise', 'calves', [], 'dumbbell'],
  // 복근
  ['crunch', '크런치', 'Crunch', 'abs', [], 'bodyweight'],
  ['cable-crunch', '케이블 크런치', 'Cable Crunch', 'abs', [], 'cable'],
  ['hanging-leg-raise', '행잉 레그 레이즈', 'Hanging Leg Raise', 'abs', ['forearms'], 'bodyweight'],
  ['lying-leg-raise', '라잉 레그 레이즈', 'Lying Leg Raise', 'abs', [], 'bodyweight'],
  ['plank', '플랭크(초 단위는 횟수 칸)', 'Plank', 'abs', [], 'bodyweight'],
  ['ab-wheel', '앱 롤아웃', 'Ab Wheel Rollout', 'abs', [], 'other'],
  ['russian-twist', '러시안 트위스트', 'Russian Twist', 'abs', [], 'bodyweight'],
  ['ab-crunch-machine', '앱 크런치 머신', 'Ab Crunch Machine', 'abs', [], 'machine'],
  // 전완
  ['wrist-curl', '리스트 컬', 'Wrist Curl', 'forearms', [], 'dumbbell'],
  ['reverse-curl', '리버스 컬', 'Reverse Curl', 'forearms', ['biceps'], 'barbell'],
  ['farmers-walk', '파머스 워크', "Farmer's Walk", 'forearms', ['back'], 'dumbbell'],
  // 유산소
  ['treadmill', '러닝머신(분 단위는 횟수 칸)', 'Treadmill', 'cardio', [], 'machine'],
  ['cycle', '실내 자전거', 'Stationary Bike', 'cardio', [], 'machine'],
  ['stair-climber', '천국의 계단', 'Stair Climber', 'cardio', [], 'machine'],
  ['rowing-machine', '로잉 머신', 'Rowing Machine', 'cardio', ['back'], 'machine'],
  ['burpee', '버피', 'Burpee', 'cardio', ['chest', 'quads'], 'bodyweight'],
  ['jump-rope', '줄넘기', 'Jump Rope', 'cardio', ['calves'], 'other'],
]

export const BUILTIN_EXERCISES: Exercise[] = rows.map(([id, name, nameEn, primary, secondary, equipment]) => ({
  id,
  name,
  nameEn,
  primary,
  secondary,
  equipment,
}))

const LOWER: Muscle[] = ['quads', 'hamstrings', 'glutes', 'calves']

/** 기본 증량 단위: 하체 바벨/머신 5kg, 덤벨 2kg, 그 외 2.5kg */
export function defaultIncrement(e: Exercise | undefined): number {
  if (!e) return 2.5
  if (e.equipment === 'dumbbell') return 2
  if (e.equipment === 'bodyweight') return 0
  if (LOWER.includes(e.primary) && e.primary !== 'calves') return 5
  return 2.5
}

export function defaultRepRange(e: Exercise | undefined): [number, number] {
  if (!e) return [8, 12]
  if (['deadlift', 'squat', 'bench-press', 'ohp', 'front-squat', 'sumo-deadlift'].includes(e.id)) return [5, 8]
  if (e.primary === 'abs' || e.primary === 'calves' || e.primary === 'cardio') return [12, 20]
  if (e.secondary.length === 0) return [10, 15]
  return [8, 12]
}

export function searchExercises(list: Exercise[], q: string): Exercise[] {
  const t = q.trim().toLowerCase().replace(/\s+/g, '')
  if (!t) return list
  return list.filter((e) => {
    const hay = (e.name + e.nameEn + MUSCLE_LABEL[e.primary] + EQUIPMENT_LABEL[e.equipment]).toLowerCase().replace(/\s+/g, '')
    return hay.includes(t)
  })
}

/** 대체 운동 추천: 주 근육 동일 > 보조 근육 겹침 순 */
export function substitutes(list: Exercise[], target: Exercise): Exercise[] {
  const score = (e: Exercise) => {
    if (e.id === target.id) return -1
    let sc = 0
    if (e.primary === target.primary) sc += 10
    if (target.secondary.includes(e.primary)) sc += 2
    sc += e.secondary.filter((m) => target.secondary.includes(m) || m === target.primary).length
    return sc
  }
  return list
    .map((e) => [e, score(e)] as const)
    .filter(([, sc]) => sc >= 10)
    .sort((a, b) => b[1] - a[1])
    .map(([e]) => e)
}
