import { type ReactNode, useEffect, useReducer, useRef } from 'react'
import { categoryData } from '../../content/categories'
import { poolWords } from '../../domain/content/usedWordCycle'
import { GameContext } from './gameContext'
import { loadGame, saveGame } from './gamePersistence'
import { type GameState, gameReducer, initialState } from './gameReducer'
import { recordAssignment } from './impostorStreaks'
import { recordOpener } from './openerStreaks'
import { loadConfig, saveConfig } from './persistence'
import { addUsedWord } from './usedWords'

function init(base: GameState): GameState {
  const game = loadGame()
  if (game) return game
  const persisted = loadConfig()
  if (!persisted) return base
  return { ...base, config: { ...base.config, ...persisted } as GameState['config'] }
}

export function GameProvider({
  children,
  initialState: seededState,
}: {
  children: ReactNode
  initialState?: GameState
}) {
  const [state, dispatch] = useReducer(
    gameReducer,
    seededState ?? initialState,
    seededState ? (s) => s : init,
  )
  const lastSaved = useRef<GameState['config']>(null)

  useEffect(() => {
    if (state.config && state.config !== lastSaved.current) {
      lastSaved.current = state.config
      saveConfig(state.config)
    }
  }, [state.config])

  useEffect(() => {
    if (!seededState) saveGame(state)
  }, [state, seededState])

  // Record each newly assigned word so no-repeat selection accumulates across
  // games within a session. Depends only on the assignment identity, so it
  // runs once per assignment.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    if (state.assignment && state.config) {
      addUsedWord(
        state.config.locale,
        state.assignment.word,
        poolWords(categoryData, state.config.categoryIds, state.config.locale),
      )
      recordAssignment(state.assignment)
    }
  }, [state.assignment])

  // Count the opener once it is final. The round key makes it idempotent, so a
  // reload that restores the same starter and round never counts it twice.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new starter or round counts
  useEffect(() => {
    const { assignment, starterId, round, eliminatedIds } = state
    if (!assignment || !starterId) return
    const alive = assignment.players.filter((p) => !eliminatedIds.includes(p.id))
    if (!alive.some((p) => p.id === starterId)) return
    recordOpener(assignment, round, alive, starterId)
  }, [state.starterId, state.round])

  return <GameContext.Provider value={{ state, dispatch }}>{children}</GameContext.Provider>
}
