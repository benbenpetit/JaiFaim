import { ColorLabel, TypoLabel } from '@/types'
import { Text, type TextProps } from 'react-native'
import T from '@/constants/theme'

interface ThemedTextProps extends TextProps {
  color?: ColorLabel
  typo?: TypoLabel
  align?: 'left' | 'center' | 'right'
}

export const ThemeText = ({
  color = 'darkChill',
  typo,
  align = 'left',
  style,
  ...rest
}: ThemedTextProps) => {
  return (
    <Text
      style={[
        {
          color: T.colors[color],
          textAlign: align
        },
        typo && { ...T.typos[typo] },
        style
      ]}
      {...rest}
    />
  )
}
