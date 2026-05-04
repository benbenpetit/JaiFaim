import {
  TouchableOpacity,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ActivityIndicator
} from 'react-native'
import T from '@/constants/theme'

type CtaVariant = 'primary' | 'secondary' | 'tertiary' | 'ghost' | 'danger'

interface CtaProps {
  label: string
  onPress: () => void
  variant?: CtaVariant
  withShadow?: boolean
  loading?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

const variants = {
  primary: {
    backgroundColor: T.colors.greenPrimary,
    color: T.colors.white
  },
  secondary: {
    backgroundColor: T.colors.greenSecondary,
    color: T.colors.greenPrimary
  },
  tertiary: {
    backgroundColor: T.colors.greenSoft,
    color: T.colors.greenPrimary
  },
  ghost: {
    backgroundColor: 'transparent',
    color: T.colors.greenPrimary
  },
  danger: {
    backgroundColor: T.colors.red,
    color: T.colors.white
  }
}

export const Cta = ({
  label,
  onPress,
  variant = 'primary',
  withShadow,
  loading,
  disabled,
  style
}: CtaProps) => {
  const isDisabled = disabled || loading

  return (
    <TouchableOpacity
      style={[
        styles.base,
        variants[variant],
        withShadow && { boxShadow: T.shadows.sm },
        style
      ]}
      disabled={isDisabled}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {!loading ? (
        <Text
          style={[styles.label, { color: variants[variant].color }]}
          numberOfLines={1}
        >
          {label}
        </Text>
      ) : (
        <ActivityIndicator
          size='small'
          color={variant === 'ghost' ? T.colors.greenPrimary : '#FFFFFF'}
        />
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 50,
    paddingVertical: 14,
    paddingHorizontal: 24
  },
  label: {
    ...T.typos.h4
  }
})
