import { describe, expect, it } from 'vitest'
import type { TFunction } from 'i18next'
import type { Assignment, Player } from '../../src/domain/game/types'
import { roleCardFace } from '../../src/presentation/components/roleCardFace'

const t = ((key: string, options?: { names: string }) =>
  options ? `${key}[${options.names}]` : key) as unknown as TFunction

const player = (id: string, isImpostor: boolean, clue: string | null = null): Player => ({
  id,
  name: id.toUpperCase(),
  isImpostor,
  clue,
})
const assignmentOf = (players: Player[]): Assignment => ({
  players,
  word: 'Playa',
  categoryId: 'home',
  impostorIds: players.filter((p) => p.isImpostor).map((p) => p.id),
})

const crew = player('c', false)
const withClue = player('a', true, 'Sol')
const noClue = player('a', true)
const partner = player('b', true)

describe('roleCardFace', () => {
  it('shows the word to the crew', () => {
    expect(roleCardFace(crew, assignmentOf([crew, withClue, partner]), true, t)).toEqual({
      title: 'reveal.crew',
      display: 'Playa',
      support: 'reveal.crewHint',
    })
  })

  it.each([
    [
      'a clue, partner seen',
      [crew, withClue, partner],
      withClue,
      true,
      'Sol',
      'reveal.clueHint · reveal.withImpostors[B]',
    ],
    [
      'a clue, partner hidden',
      [crew, withClue, partner],
      withClue,
      false,
      'Sol',
      'reveal.clueHint',
    ],
    [
      'no clue, partner seen',
      [crew, noClue, partner],
      noClue,
      true,
      'reveal.noClueWord',
      'reveal.noClueHint · reveal.withImpostors[B]',
    ],
    [
      'no clue, no partner',
      [crew, noClue, player('d', false)],
      noClue,
      true,
      'reveal.noClueWord',
      'reveal.noClueHint',
    ],
    [
      'two partners, crew in between',
      [noClue, crew, partner, player('e', true)],
      noClue,
      true,
      'reveal.noClueWord',
      'reveal.noClueHint · reveal.withImpostors[B, E]',
    ],
  ])('tells an impostor with %s', (_, players, who, sees, display, support) => {
    expect(roleCardFace(who, assignmentOf(players), sees, t)).toEqual({
      title: 'reveal.impostor',
      display,
      support,
    })
  })
})
