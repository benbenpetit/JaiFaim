import { SpacingSize } from '@/types'
import T from '@/constants/theme'

export const getSpacingValue = (spacingSize?: SpacingSize): number => {
  if (!spacingSize) return 0

  return T.spacings[spacingSize]
}
