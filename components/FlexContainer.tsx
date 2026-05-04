import { ReactNode } from 'react'
import { getSpacingValue } from '@/utils/get-spacing-value'
import { StyleSheet, View, type ViewProps } from 'react-native'
import { SpacingSize } from '@/types'

export interface FlexContainerProps extends ViewProps {
  children: ReactNode
  fill?: boolean
  dir?: 'row' | 'column'
  center?: boolean
  spaceBetween?: boolean
  rowGap?: SpacingSize
  columnGap?: SpacingSize
  gap?: SpacingSize
}

export const FlexContainer = ({
  children,
  fill,
  dir = 'column',
  center,
  spaceBetween,
  gap,
  rowGap,
  columnGap,
  style,
  ...rest
}: FlexContainerProps) => {
  if (gap) {
    rowGap = gap
    columnGap = gap
  }

  return (
    <View
      style={[
        styles.container,
        fill && styles.fill,
        { flexDirection: dir },
        { rowGap: getSpacingValue(rowGap) },
        { columnGap: getSpacingValue(columnGap) },
        center && styles.center,
        spaceBetween && styles.spaceBetween,
        style
      ]}
      {...rest}
    >
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    display: 'flex',
    width: '100%'
  },
  fill: {
    flex: 1
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  spaceBetween: {
    justifyContent: 'space-between'
  }
})
