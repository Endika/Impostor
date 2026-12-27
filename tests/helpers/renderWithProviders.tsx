import { type RenderResult, render } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import i18n from '../../src/presentation/i18n'
import { GameProvider } from '../../src/presentation/state/GameProvider'
import type { GameState } from '../../src/presentation/state/gameReducer'

interface Options {
  initialState?: GameState
}

export function renderWithProviders(
  ui: ReactElement,
  { initialState }: Options = {},
): RenderResult {
  void i18n.changeLanguage('en')
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <GameProvider initialState={initialState}>{children}</GameProvider>
  )
  return render(ui, { wrapper: Wrapper })
}
