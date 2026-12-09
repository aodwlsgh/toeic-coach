// 학습 기록을 폰 안(LocalStorage = 브라우저 속 작은 서랍)에 저장하고 불러온다.
// 저장 데이터에는 version(버전 번호)이 붙어 있어서, 나중에 모양이 바뀌어도
// migrate(이사) 함수가 옛날 모양을 새 모양으로 안전하게 옮겨 준다.
import type { AnswerRecord } from '../engine/session.ts'

export const STORAGE_KEY = 'toeic-coach:save'
export const CORRUPT_PREFIX = 'toeic-coach:corrupt:'
export const CURRENT_VERSION = 1
/** 문제 풀이 기록은 최근 것만 남긴다 (서랍이 넘치지 않게) */
export const MAX_HISTORY = 2000

export type LessonRecord = {
  /** 처음 시도에서 가장 많이 맞힌 개수 */
  bestCorrect: number
  total: number
  timesCompleted: number
  lastCompletedAt: string
}

export type SaveDataV1 = {
  version: 1
  createdAt: string
  /** 문제 풀이 기록 (오래된 것 → 최근 것) */
  history: AnswerRecord[]
  /** 레슨별 완료 기록 */
  lessons: Record<string, LessonRecord>
}

export type SaveData = SaveDataV1

/** 저장 공간 흉내 (테스트에서 가짜 서랍을 넣기 위해) */
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

export function createEmptySave(now: Date): SaveData {
  return { version: CURRENT_VERSION, createdAt: now.toISOString(), history: [], lessons: {} }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * 어떤 모양의 데이터든 받아서 최신 모양으로 바꾼다.
 * 알아볼 수 없는 데이터면 null을 돌려준다.
 * (나중에 version 2가 생기면 여기에 "1 → 2 이사" 단계를 추가한다)
 */
export function migrate(raw: unknown): SaveData | null {
  if (!isObject(raw) || typeof raw.version !== 'number') return null
  if (raw.version === 1) {
    if (typeof raw.createdAt !== 'string' || !Array.isArray(raw.history) || !isObject(raw.lessons)) return null
    return raw as SaveDataV1
  }
  return null
}

export type LoadResult = {
  data: SaveData
  /** 망가진 데이터를 발견해서 따로 보관하고 새로 시작했는지 */
  recovered: boolean
}

export function loadSave(store: KeyValueStore, now: Date): LoadResult {
  let text: string | null = null
  try {
    text = store.getItem(STORAGE_KEY)
  } catch {
    return { data: createEmptySave(now), recovered: false }
  }
  if (text === null) return { data: createEmptySave(now), recovered: false }

  let parsed: unknown = undefined
  try {
    parsed = JSON.parse(text)
  } catch {
    // 아래에서 망가진 데이터로 처리
  }
  const data = migrate(parsed)
  if (data) return { data, recovered: false }

  // 망가졌거나 알아볼 수 없는 데이터: 지우지 않고 다른 이름으로 보관해 둔 뒤 새로 시작
  try {
    store.setItem(CORRUPT_PREFIX + now.toISOString(), text)
  } catch {
    // 보관도 실패하면 어쩔 수 없음
  }
  return { data: createEmptySave(now), recovered: true }
}

/** 저장한다. 실패하면(서랍이 꽉 찼거나 막혀 있으면) false */
export function writeSave(store: KeyValueStore, data: SaveData): boolean {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function addAnswers(data: SaveData, records: AnswerRecord[]): SaveData {
  const history = [...data.history, ...records].slice(-MAX_HISTORY)
  return { ...data, history }
}

export function completeLesson(
  data: SaveData,
  lessonId: string,
  firstTryCorrect: number,
  total: number,
  now: Date,
): SaveData {
  const prev = data.lessons[lessonId]
  const record: LessonRecord = {
    bestCorrect: Math.max(prev?.bestCorrect ?? 0, firstTryCorrect),
    total,
    timesCompleted: (prev?.timesCompleted ?? 0) + 1,
    lastCompletedAt: now.toISOString(),
  }
  return { ...data, lessons: { ...data.lessons, [lessonId]: record } }
}
