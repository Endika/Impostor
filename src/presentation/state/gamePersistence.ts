import type { GameState } from './gameReducer'
import { readJson, removeKey, writeJson } from './storage'

const GAME_KEY = 'impostor.game'

const IN_PROGRESS: ReadonlySet<GameState['screen']> = new Set([
  'reveal',
  'round',
  'vote',
  'guess',
  'elimination',
])

export function isInProgress(state: GameState): boolean {
  return IN_PROGRESS.has(state.screen) && state.assignment !== null && state.config !== null
}

/** Keeps a game in progress on the device so a reload or a killed PWA resumes it. */
export function saveGame(state: GameState): void {
  if (isInProgress(state)) writeJson(GAME_KEY, state)
  else removeKey(GAME_KEY)
}

export function loadGame(): GameState | null {
  const parsed = readJson(GAME_KEY) as Partial<GameState> | null
  if (
    !parsed ||
    !IN_PROGRESS.has(parsed.screen as GameState['screen']) ||
    !parsed.assignment ||
    !parsed.config ||
    !Array.isArray(parsed.eliminatedIds)
  ) {
    return null
  }
  return {
    revealIndex: 0,
    outcome: null,
    votedPlayerId: null,
    lastElimination: null,
    guesserId: null,
    round: 1,
    starterId: null,
    ...parsed,
  } as GameState
}
