import React from 'react'
import {
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
  type TouchableOpacityProps
} from 'react-native'
import T from '@/constants/theme'
import { LucideIcon } from 'lucide-react-native'
import { SpacingSize } from '@/types'
import { Image } from 'expo-image'

type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'inverted'

interface ButtonProps extends TouchableOpacityProps {
  icon?: LucideIcon
  uri?: string
  size?: SpacingSize
  onPress: () => void
  variant?: ButtonVariant
  square?: boolean
  shadow?: 'inner' | 'outer'
  loading?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

const variants = {
  primary: {
    backgroundColor: T.colors.greenPrimary,
    color: '#FFFFFF'
  },
  secondary: {
    backgroundColor: T.colors.greenSecondary,
    color: T.colors.greenPrimary
  },
  tertiary: {
    backgroundColor: T.colors.greenSoft,
    color: T.colors.greenPrimary
  },
  inverted: {
    backgroundColor: '#FFFFFF',
    color: T.colors.greenPrimary
  }
}

export const Button = ({
  icon: Icon,
  uri,
  size = '3xl',
  onPress,
  variant = 'primary',
  square,
  shadow,
  loading,
  disabled,
  style,
  ...rest
}: ButtonProps) => {
  const padding = T.spacings[size] / 4

  return (
    <TouchableOpacity
      style={[
        styles.base,
        variants[variant],
        disabled && styles.disabled,
        {
          width: T.spacings[size],
          height: T.spacings[size],
          padding,
          borderRadius: square ? 8 : 50
        },
        !!shadow && {
          boxShadow: T.shadows.xs + (shadow === 'inner' && ' inset')
        },
        style
      ]}
      onPress={onPress}
      disabled={loading || disabled}
      activeOpacity={0.8}
      {...rest}
    >
      {Icon && (
        <Icon
          size={'100%'}
          strokeWidth={1.65}
          color={variants[variant].color}
        />
      )}
      {uri && <Image source={uri} style={{ width: '100%', height: '100%' }} />}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 50,
    width: T.spacings['3xl'],
    height: T.spacings['3xl']
  },
  disabled: {
    opacity: 0.6
  },
  shadowInner: {
    boxShadow: `inset ${T.shadows.sm}`
  },
  shadowOuter: {
    boxShadow: T.shadows.sm
  }
})
