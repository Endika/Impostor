import { nextStreaks, streakOf } from '../../domain/game/streakRotation'
import { readJson, writeJson } from './storage'

interface StoredStreaks {
  lastKey: unknown
  streaks: Record<string, number>
}

function loadStreakStore(storageKey: string, keyField: string): StoredStreaks {
  const record = readJson(storageKey) as Record<string, unknown> | null
  const streaks = record?.streaks
  const clean: Record<string, number> = {}
  if (typeof streaks === 'object' && streaks !== null && !Array.isArray(streaks)) {
    const source = streaks as Record<string, number>
    for (const name of Object.keys(source)) clean[name] = streakOf(source, name)
  }
  return { lastKey: record?.[keyField], streaks: clean }
}

export function loadStreaks(storageKey: string, keyField: string): Record<string, number> {
  return loadStreakStore(storageKey, keyField).streaks
}

export function recordStreaks(
  storageKey: string,
  keyField: string,
  eventKey: string,
  players: { name: string; hit: boolean }[],
): void {
  const stored = loadStreakStore(storageKey, keyField)
  if (stored.lastKey === eventKey) return
  writeJson(storageKey, {
    [keyField]: eventKey,
    streaks: nextStreaks(stored.streaks, players),
  })
}
