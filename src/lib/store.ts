import { useSyncExternalStore } from 'react'
import type { RealtimeChannel, Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Exercise, FoodInfo, MealEntry, Profile, Routine, WeightLog, Workout } from './types'

/**
 * 모든 사용자 데이터는 Supabase `records` 테이블(kind + data jsonb) 한 곳에 저장한다.
 * - 쓰기: 화면에 즉시 반영(낙관적) → Supabase upsert. 실패(오프라인 등)하면 outbox에 쌓아 재시도.
 * - 읽기: 로그인 시 전체 로드 + Realtime 구독으로 다른 기기의 변경을 즉시 반영.
 * - localStorage에 캐시해 앱을 다시 열면 바로 보이게 한다.
 * Supabase 설정이 없으면 로컬 모드(이 기기에만 저장).
 */

export interface Kinds {
  profile: Profile
  meal: MealEntry
  food: FoodInfo
  weight: WeightLog
  workout: Workout
  routine: Routine
  exercise: Exercise
}
export type Kind = keyof Kinds
const KINDS: Kind[] = ['profile', 'meal', 'food', 'weight', 'workout', 'routine', 'exercise']

type Op = { op: 'put'; kind: Kind; id: string; data: unknown } | { op: 'del'; kind: Kind; id: string }

type SyncStatus = 'local' | 'connecting' | 'live' | 'offline'

type State = { [K in Kind]: Kinds[K][] } & { status: SyncStatus; pending: number; userId: string | null }

const emptyData = () => Object.fromEntries(KINDS.map((k) => [k, []])) as unknown as { [K in Kind]: Kinds[K][] }

let state: State = { ...emptyData(), status: supabase ? 'connecting' : 'local', pending: 0, userId: null }
const listeners = new Set<() => void>()
let channel: RealtimeChannel | null = null

function cacheKey(uid: string | null) {
  return `helth:data:${uid ?? 'local'}`
}
function outboxKey(uid: string | null) {
  return `helth:outbox:${uid ?? 'local'}`
}

function emit() {
  for (const l of listeners) l()
}

function setState(patch: Partial<State>) {
  state = { ...state, ...patch }
  emit()
}

function persist() {
  const data = Object.fromEntries(KINDS.map((k) => [k, state[k]]))
  try {
    localStorage.setItem(cacheKey(state.userId), JSON.stringify(data))
  } catch {
    // 저장 공간 부족 등은 무시 (서버가 원본)
  }
}

function loadCache(uid: string | null) {
  try {
    const raw = localStorage.getItem(cacheKey(uid))
    if (raw) return { ...emptyData(), ...JSON.parse(raw) }
  } catch {
    /* ignore */
  }
  return emptyData()
}

function readOutbox(): Op[] {
  try {
    return JSON.parse(localStorage.getItem(outboxKey(state.userId)) ?? '[]')
  } catch {
    return []
  }
}
function writeOutbox(ops: Op[]) {
  localStorage.setItem(outboxKey(state.userId), JSON.stringify(ops))
  if (state.pending !== ops.length) setState({ pending: ops.length })
}

function applyLocal(kind: Kind, id: string, data: unknown | null) {
  const list = state[kind] as { id: string }[]
  const next = data == null ? list.filter((x) => x.id !== id) : upsertInto(list, data as { id: string })
  setState({ [kind]: next } as Partial<State>)
  persist()
}

function upsertInto<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id)
  if (i === -1) return [...list, item]
  const copy = list.slice()
  copy[i] = item
  return copy
}

function dateOf(data: unknown): string | null {
  const d = (data as { date?: string }).date
  return typeof d === 'string' ? d : null
}

async function send(op: Op): Promise<boolean> {
  if (!supabase || !state.userId) return true
  try {
    if (op.op === 'put') {
      const { error } = await supabase.from('records').upsert({
        id: op.id,
        user_id: state.userId,
        kind: op.kind,
        date: dateOf(op.data),
        data: op.data,
        updated_at: new Date().toISOString(),
      })
      if (error) throw error
    } else {
      const { error } = await supabase.from('records').delete().eq('id', op.id)
      if (error) throw error
    }
    return true
  } catch (e) {
    console.warn('sync failed', e)
    return false
  }
}

let flushing = false
async function flush() {
  if (flushing || !supabase || !state.userId) return
  flushing = true
  try {
    let ops = readOutbox()
    while (ops.length) {
      const ok = await send(ops[0])
      if (!ok) {
        setState({ status: 'offline' })
        break
      }
      ops = ops.slice(1)
      writeOutbox(ops)
    }
    if (ops.length === 0 && state.status === 'offline') setState({ status: 'live' })
  } finally {
    flushing = false
  }
}

function enqueue(op: Op) {
  // 같은 레코드에 대한 이전 대기 작업은 최신 것으로 대체
  const ops = readOutbox().filter((o) => o.id !== op.id)
  ops.push(op)
  writeOutbox(ops)
  void flush()
}

export function put<K extends Kind>(kind: K, item: Kinds[K]) {
  applyLocal(kind, (item as { id: string }).id, item)
  if (supabase) enqueue({ op: 'put', kind, id: (item as { id: string }).id, data: item })
}

export function remove(kind: Kind, id: string) {
  applyLocal(kind, id, null)
  if (supabase) enqueue({ op: 'del', kind, id })
}

export function getAll<K extends Kind>(kind: K): Kinds[K][] {
  return state[kind] as Kinds[K][]
}

export function useCollection<K extends Kind>(kind: K): Kinds[K][] {
  return useSyncExternalStore(subscribe, () => state[kind] as Kinds[K][])
}

export function useSyncStatus() {
  return useSyncExternalStore(subscribe, () => state.status) as SyncStatus
}
export function usePending() {
  return useSyncExternalStore(subscribe, () => state.pending)
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** 서버에서 전체 데이터를 다시 가져오되, 아직 전송 안 된 로컬 변경은 덮어쓰지 않음 */
async function pullAll() {
  if (!supabase || !state.userId) return
  const rows: { id: string; kind: Kind; data: unknown }[] = []
  const pageSize = 1000
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('records')
      .select('id, kind, data')
      .range(from, from + pageSize - 1)
    if (error) {
      setState({ status: 'offline' })
      return
    }
    rows.push(...(data as typeof rows))
    if (data.length < pageSize) break
  }
  const next = emptyData() as Record<Kind, { id: string }[]>
  for (const r of rows) if (KINDS.includes(r.kind)) next[r.kind].push(r.data as { id: string })
  for (const op of readOutbox()) {
    if (op.op === 'put') next[op.kind] = upsertInto(next[op.kind], op.data as { id: string })
    else next[op.kind] = next[op.kind].filter((x) => x.id !== op.id)
  }
  setState(next as unknown as Partial<State>)
  persist()
}

function subscribeRealtime(uid: string) {
  if (!supabase) return
  channel?.unsubscribe()
  channel = supabase
    .channel(`records:${uid}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'records', filter: `user_id=eq.${uid}` }, (payload) => {
      if (payload.eventType === 'DELETE') {
        const old = payload.old as { id: string; kind?: Kind }
        for (const k of KINDS) if ((state[k] as { id: string }[]).some((x) => x.id === old.id)) applyLocal(k, old.id, null)
      } else {
        const row = payload.new as { id: string; kind: Kind; data: unknown }
        // 내가 아직 보내는 중인 변경이면 무시(로컬이 더 최신)
        if (readOutbox().some((o) => o.id === row.id)) return
        if (KINDS.includes(row.kind)) applyLocal(row.kind, row.id, row.data)
      }
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        setState({ status: 'live' })
        // 연결이 끊겼다 다시 붙은 경우 놓친 변경을 다시 받아옴
        void pullAll().then(flush)
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        if (state.userId) setState({ status: 'offline' })
      }
    })
}

export async function startSession(session: Session | null) {
  const uid = session?.user.id ?? null
  if (!supabase) {
    setState({ ...loadCache(null), userId: null, status: 'local', pending: 0 })
    return
  }
  if (uid === state.userId && channel) return
  channel?.unsubscribe()
  channel = null
  if (!uid) {
    setState({ ...emptyData(), userId: null, status: 'connecting', pending: 0 })
    return
  }
  setState({ ...loadCache(uid), userId: uid, status: 'connecting' })
  setState({ pending: readOutbox().length })
  await flush()
  await pullAll()
  subscribeRealtime(uid)
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void flush())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.userId) void pullAll().then(flush)
  })
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  // http(비보안) 환경 대비 폴백
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}
