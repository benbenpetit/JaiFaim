import React, { useState } from 'react'
import { TouchableOpacity, View, StyleSheet } from 'react-native'
import T from '@/constants/theme'
import { ThemeText } from '@/components/ThemeText'
import { DashedBorder } from '@/components/DashedBorder'

interface PillProps {
  label: string
  isActive?: boolean
  onPress: () => void
}

export const Pill = ({ label, isActive, onPress }: PillProps) => {
  const [size, setSize] = useState({ width: 0, height: 0 })

  return (
    <View
      style={{ position: 'relative' }}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
    >
      <TouchableOpacity
        style={[styles.pill, isActive && styles.pillActive]}
        onPress={onPress}
        activeOpacity={1}
      >
        <ThemeText
          typo='pp'
          style={{
            lineHeight: 14,
            color: isActive ? '#FFFFFF' : T.colors.greenPrimary
          }}
        >
          {label}
        </ThemeText>
      </TouchableOpacity>
      <DashedBorder
        width={size.width}
        height={size.height}
        radius={14}
        color={T.colors.greenPrimary}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 7
  },
  pillActive: {
    backgroundColor: T.colors.greenPrimary
  }
})
