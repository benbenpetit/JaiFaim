import React from 'react'
import { View, StyleProp, ViewStyle } from 'react-native'

export const Separator = ({ style }: { style?: StyleProp<ViewStyle> }) => {
  return (
    <View
      style={[
        { height: 1, backgroundColor: '#D1D5DB', marginVertical: 16 },
        style
      ]}
    />
  )
}
