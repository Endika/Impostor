import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../helpers/mulberry32'
import { assignRoles } from '../../src/application/assignRoles'
import { InMemoryWordBank } from '../../src/domain/content/InMemoryWordBank'
import type { GameConfig } from '../../src/domain/game/types'

const bank = new InMemoryWordBank({
  home: { es: [{ word: 'Playa', hints: ['Costa', 'Arena', 'Sol'] }] },
})

function makeConfig(overrides: Partial<GameConfig> = {}): GameConfig {
  return {
    players: ['Ana', 'Ben', 'Cleo', 'Dan', 'Eva'],
    impostorCount: 2,
    randomImpostors: false,
    impostorSeesClue: false,
    impostorsSeeEachOther: false,
    differentCluePerImpostor: false,
    categoryIds: ['home'],
    locale: 'es',
    ...overrides,
  }
}

describe('assignRoles', () => {
  it('marks exactly impostorCount players in fixed mode', () => {
    const assignment = assignRoles(
      makeConfig({ impostorCount: 2, randomImpostors: false }),
      bank,
      () => 0,
    )
    const impostors = assignment.players.filter((p) => p.isImpostor)
    expect(impostors).toHaveLength(2)
    expect(assignment.impostorIds).toHaveLength(2)
  })

  it('picks the minimum count (1) in random mode when rng() returns 0', () => {
    const assignment = assignRoles(makeConfig({ randomImpostors: true }), bank, () => 0)
    const impostors = assignment.players.filter((p) => p.isImpostor)
    expect(impostors).toHaveLength(1)
    expect(assignment.impostorIds).toHaveLength(1)
  })

  it('leaves two crew in random mode when impostors do not see each other', () => {
    // 5 players -> at most 3 impostors against 2 crew.
    const assignment = assignRoles(makeConfig({ randomImpostors: true }), bank, () => 0.99)
    expect(assignment.impostorIds).toHaveLength(3)
  })

  it('keeps at most half the players in random mode when impostors see each other', () => {
    // 5 players -> at most 2 impostors against 3 crew.
    const assignment = assignRoles(
      makeConfig({ randomImpostors: true, impostorsSeeEachOther: true }),
      bank,
      () => 0.99,
    )
    expect(assignment.impostorIds).toHaveLength(2)
  })

  it('never draws more impostors than the chosen maximum in random mode', () => {
    const assignment = assignRoles(
      makeConfig({ randomImpostors: true, maxRandomImpostors: 2 }),
      bank,
      () => 0.99,
    )
    expect(assignment.impostorIds).toHaveLength(2)
  })

  it('clamps a maximum above the table limit in random mode', () => {
    // 5 players -> at most 3 impostors, whatever maximum was saved.
    const assignment = assignRoles(
      makeConfig({ randomImpostors: true, maxRandomImpostors: 9 }),
      bank,
      () => 0.99,
    )
    expect(assignment.impostorIds).toHaveLength(3)
  })

  it('assigns the picked word and category', () => {
    const assignment = assignRoles(makeConfig(), bank, () => 0)
    expect(assignment.word).toBe('Playa')
    expect(assignment.categoryId).toBe('home')
  })

  it('gives crew players a null clue', () => {
    const assignment = assignRoles(makeConfig({ impostorSeesClue: true }), bank, () => 0)
    for (const p of assignment.players) if (!p.isImpostor) expect(p.clue).toBeNull()
  })

  it('gives every impostor a null clue when impostorSeesClue is false', () => {
    const assignment = assignRoles(makeConfig({ impostorSeesClue: false }), bank, () => 0)
    for (const p of assignment.players) if (p.isImpostor) expect(p.clue).toBeNull()
  })

  it('gives all impostors the same clue when differentCluePerImpostor is false', () => {
    const assignment = assignRoles(
      makeConfig({ impostorSeesClue: true, differentCluePerImpostor: false }),
      bank,
      () => 0,
    )
    const impostors = assignment.players.filter((p) => p.isImpostor)
    expect(impostors.length).toBeGreaterThanOrEqual(2)
    const clues = impostors.map((p) => p.clue)
    expect(clues.every((c) => c !== null)).toBe(true)
    expect(new Set(clues).size).toBe(1)
  })

  it('gives each impostor a distinct clue when differentCluePerImpostor is true', () => {
    const assignment = assignRoles(
      makeConfig({
        impostorCount: 2,
        randomImpostors: false,
        impostorSeesClue: true,
        differentCluePerImpostor: true,
      }),
      bank,
      () => 0,
    )
    const impostors = assignment.players.filter((p) => p.isImpostor)
    expect(impostors).toHaveLength(2)
    const clues = impostors.map((p) => p.clue)
    expect(clues.every((c) => c !== null)).toBe(true)
    // Both clues are drawn from the word's hints and are distinct.
    const hints = ['Costa', 'Arena', 'Sol']
    for (const c of clues) expect(hints).toContain(c)
    expect(new Set(clues).size).toBe(2)
  })

  it('gives every player a unique id', () => {
    const assignment = assignRoles(makeConfig(), bank, () => 0)
    const ids = assignment.players.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('does not pick an excluded word when alternatives exist', () => {
    const multiBank = new InMemoryWordBank({
      home: {
        es: [
          { word: 'Playa', hints: ['Costa', 'Arena'] },
          { word: 'Montaña', hints: ['Altura', 'Nieve'] },
        ],
      },
    })
    // rng=0 would normally pick 'Playa'; excluding it leaves only 'Montaña'.
    const assignment = assignRoles(makeConfig(), multiBank, () => 0, ['Playa'])
    expect(assignment.word).toBe('Montaña')
  })

  describe('clue draws', () => {
    const bigBank = new InMemoryWordBank({
      home: { es: [{ word: 'Playa', hints: ['Costa', 'Arena', 'Sol', 'Mar'] }] },
    })
    const clues = (overrides: Partial<GameConfig>, seed: number) =>
      assignRoles(makeConfig({ impostorSeesClue: true, ...overrides }), bigBank, mulberry32(seed))
        .players.filter((p) => p.isImpostor)
        .map((p) => p.clue)

    it('shuffles the hints so every ordered pair can reach two impostors', () => {
      const pairs = new Set<string>()
      for (let seed = 0; seed < 400; seed++) {
        const drawn = clues({ differentCluePerImpostor: true }, seed)
        expect(new Set(drawn).size).toBe(2)
        expect(drawn).not.toContain(null)
        pairs.add(drawn.join('>'))
      }
      expect(pairs.size).toBe(12)
    })

    it('draws a lone impostors hint from all of them', () => {
      const seen = new Set<string | null>()
      for (let seed = 0; seed < 200; seed++) seen.add(clues({ impostorCount: 1 }, seed)[0]!)
      expect(seen).toEqual(new Set(['Costa', 'Arena', 'Sol', 'Mar']))
    })

    it('does not shuffle the hints for a lone impostor', () => {
      const config = makeConfig({
        impostorSeesClue: true,
        impostorCount: 1,
        differentCluePerImpostor: true,
      })
      const impostor = assignRoles(config, bigBank, () => 0).players.find((p) => p.isImpostor)
      expect(impostor!.clue).toBe('Costa')
    })
  })

  it('does not exclude any word by default', () => {
    const only = new InMemoryWordBank({
      home: {
        es: [
          { word: 'Stryker was here', hints: ['a'] },
          { word: 'Otra', hints: ['b'] },
        ],
      },
    })
    expect(assignRoles(makeConfig(), only, () => 0).word).toBe('Stryker was here')
  })
})
