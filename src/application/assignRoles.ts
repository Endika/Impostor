import { uuidv7 } from 'uuidv7'
import type { Assignment, GameConfig, Player, Rng } from '../domain/game/types'
import type { WordBank } from '../domain/content/types'
import { drawByStreaks } from '../domain/game/streakRotation'
import { maxImpostorsFor } from '../domain/game/impostorLimits'

export function assignRoles(
  config: GameConfig,
  bank: WordBank,
  rng: Rng,
  excludeWords?: string[],
  streaks: Record<string, number> = {},
): Assignment {
  const impostorCount = config.randomImpostors
    ? drawImpostorCount(config, rng)
    : config.impostorCount
  const { word, categoryId, hints } = bank.pick(
    config.categoryIds,
    config.locale,
    rng,
    excludeWords,
  )
  const impostorOrder = drawByStreaks(config.players, impostorCount, streaks, rng)

  // Decide each impostor's personal clue.
  const cluesByRank = ((): (string | null)[] => {
    if (!config.impostorSeesClue) return []
    if (config.differentCluePerImpostor && impostorCount > 1) {
      const shuffled = [...hints]
      // Stryker disable next-line EqualityOperator: i >= 0 only swaps index 0 with itself
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1))
        ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
      }
      return impostorOrder.map((_, rank) => shuffled[rank % shuffled.length] ?? null)
    }
    const shared = hints[Math.floor(rng() * hints.length)] ?? null
    return impostorOrder.map(() => shared)
  })()

  const clueByIndex = new Map(impostorOrder.map((idx, rank) => [idx, cluesByRank[rank] ?? null]))

  const players: Player[] = config.players.map((name, i) => ({
    id: uuidv7(),
    name,
    isImpostor: clueByIndex.has(i),
    clue: clueByIndex.get(i) ?? null,
  }))
  return {
    players,
    word,
    categoryId,
    impostorIds: players.filter((p) => p.isImpostor).map((p) => p.id),
  }
}

function drawImpostorCount(config: GameConfig, rng: Rng): number {
  const limit = maxImpostorsFor(config.players.length, config.impostorsSeeEachOther)
  const max = Math.max(1, Math.min(config.maxRandomImpostors ?? limit, limit))
  return 1 + Math.floor(rng() * max)
}
