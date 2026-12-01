import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initialState, type GameState } from '../../src/presentation/state/gameReducer'
import { isInProgress, loadGame, saveGame } from '../../src/presentation/state/gamePersistence'
import type { Assignment, GameConfig } from '../../src/domain/game/types'

const config: GameConfig = {
  players: ['Ana', 'Ben', 'Cleo'],
  impostorCount: 1,
  randomImpostors: false,
  impostorSeesClue: false,
  impostorsSeeEachOther: false,
  differentCluePerImpostor: false,
  categoryIds: ['home'],
  locale: 'es',
}
const assignment: Assignment = {
  players: [{ id: 'p1', name: 'Ana', isImpostor: true, clue: null }],
  word: 'Playa',
  categoryId: 'home',
  impostorIds: ['p1'],
}
const playing = (screen: GameState['screen']): GameState => ({
  ...initialState,
  screen,
  config,
  assignment,
  eliminatedIds: ['p2'],
})

describe('game persistence', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(['reveal', 'round', 'vote', 'guess', 'elimination'] as const)(
    'keeps a game on the %s screen',
    (screen) => {
      saveGame(playing(screen))
      expect(loadGame()).toEqual(playing(screen))
    },
  )

  it.each([
    ['setup', playing('setup')],
    ['result', playing('result')],
    ['no assignment', { ...playing('round'), assignment: null }],
    ['no config', { ...playing('round'), config: null }],
  ])('does not keep a game with %s', (_, state) => {
    saveGame(playing('round'))
    expect(isInProgress(state)).toBe(false)
    saveGame(state)
    expect(window.localStorage.getItem('impostor.game')).toBeNull()
  })

  it('fills the fields an older saved game lacks', () => {
    const { assignment: a, config: c } = playing('round')
    window.localStorage.setItem(
      'impostor.game',
      JSON.stringify({ screen: 'round', assignment: a, config: c, eliminatedIds: [] }),
    )
    expect(loadGame()).toEqual({ ...initialState, screen: 'round', assignment: a, config })
  })

  it.each([
    ['nothing stored', null],
    ['corrupt json', 'not json'],
    ['null', 'null'],
    ['a number', '5'],
    ['a list', '[]'],
    ['an unknown screen', JSON.stringify({ ...playing('round'), screen: 'setup' })],
    ['no assignment', JSON.stringify({ ...playing('round'), assignment: null })],
    ['no config', JSON.stringify({ ...playing('round'), config: null })],
    ['no eliminated list', JSON.stringify({ ...playing('round'), eliminatedIds: 'p2' })],
  ])('ignores a stored game it cannot use: %s', (_, raw) => {
    if (raw !== null) window.localStorage.setItem('impostor.game', raw)
    expect(loadGame()).toBeNull()
  })

  it('survives storage that throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => saveGame(playing('round'))).not.toThrow()
    expect(() => saveGame(initialState)).not.toThrow()
    expect(loadGame()).toBeNull()
  })
})
