import { ColorLabel, SpacingSize, TypoLabel } from '@/types'
import { ImageStyle, Platform, TextStyle, ViewStyle } from 'react-native'
import { Easing } from 'react-native-reanimated'

const colors: Record<ColorLabel, string> = {
  greenPrimary: '#00401F',
  greenSecondary: '#ECFFC6',
  greenSoft: '#FBFFF3',
  yellowPrimary: '#FBFFF3',
  pink: '#FF41EC',
  red: '#DB1600',
  whiteChill: '#FFFEFA',
  white: '#FFFFFF',
  darkChill: '#1B1D1E',
  greyGreen: '#C9D9C8',
  grey: '#E2E2E2',
  greySoft: '#F7F7F7'
}

const typos = {
  h1: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 32,
    lineHeight: 36
  },
  h2: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 28,
    lineHeight: 34
  },
  h3: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    lineHeight: 24
  },
  h4: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
    lineHeight: 20
  },
  h5: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    lineHeight: 20
  },
  h6: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 14
  },
  p: {
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 20
  },
  pp: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 17
  },
  small: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 15
  }
} as const satisfies Record<TypoLabel, TextStyle | ViewStyle | ImageStyle>

const spacings: Record<SpacingSize, number> = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 40,
  '2xxl': 44,
  '3xl': 48,
  '4xl': 64
} as const

const shadows = {
  xs: '0px 1px 2px rgba(0, 0, 0, 0.08)',
  sm: '0px 4px 6px rgba(0, 0, 0, 0.08)'
}

const easings = {
  speedy: Easing.bezier(0.4, 0, 0, 1)
}

const fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace'
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace'
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
  }
})

const T = {
  colors,
  typos,
  spacings,
  shadows,
  easings,
  fonts
}

export default T
