import { THEME_MODE_KEYS } from 'shared/styles'
import { DEFAULT_MODE } from 'features/toggle-theme/config'

// ponytail: 13-line switch collapsed to ternary chain
export const switchMode = (m: THEME_MODE_KEYS | undefined) =>
  m === 'LIGHT' ? 'DARK' : m === 'DARK' ? 'LIGHT' : DEFAULT_MODE
