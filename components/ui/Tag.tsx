import React from 'react'
import {
  StyleSheet,
  TouchableOpacity,
  type TouchableOpacityProps
} from 'react-native'
import T from '@/constants/theme'
import { ThemeText } from '@/components/ThemeText'
import { ColorLabel } from '@/types'
import { X } from 'lucide-react-native'

interface TagProps extends TouchableOpacityProps {
  label: string
  variant?: 'secondary' | 'tertiary'
  shadow?: 'inner' | 'outer'
  canDelete?: boolean
  onPress?: () => void
}

const variants: Record<string, { backgroundColor: string; color: ColorLabel }> =
  {
    secondary: {
      backgroundColor: T.colors.greenSecondary,
      color: 'greenPrimary'
    },
    tertiary: {
      backgroundColor: T.colors.greenSoft,
      color: 'greenPrimary'
    }
  }

export const Tag = ({
  onPress,
  label,
  shadow,
  canDelete,
  variant = 'secondary',
  style,
  ...rest
}: TagProps) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={1}
      style={[
        styles.base,
        { backgroundColor: variants[variant].backgroundColor },
        !!shadow && {
          boxShadow: T.shadows.xs + (shadow === 'inner' && ' inset')
        },
        canDelete && { paddingRight: 8 },
        style
      ]}
      {...rest}
    >
      <ThemeText typo='p'>{label}</ThemeText>
      {canDelete && (
        <X
          size={14}
          color={T.colors.darkChill}
          style={{ opacity: 0.8, marginTop: 1 }}
        />
      )}
    </TouchableOpacity>
  )
}
const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    paddingVertical: 4,
    paddingLeft: 11,
    paddingRight: 11,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2
  }
})
