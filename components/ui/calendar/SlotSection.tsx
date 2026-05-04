import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import { ReactNode } from 'react'
import { StyleSheet, View, type ViewProps } from 'react-native'
import T from '@/constants/theme'

interface SlotSectionProps extends ViewProps {
  title: string
  children: ReactNode
}

export const SlotSection = ({
  title,
  children,
  style,
  ...rest
}: SlotSectionProps) => {
  return (
    <FlexContainer gap='xs' style={style} {...rest}>
      <FlexContainer dir='row' gap='xs' center>
        <ThemeText typo='p'>{title}</ThemeText>
        <View style={styles.line} />
      </FlexContainer>
      {children}
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  line: {
    height: 1,
    flex: 1,
    backgroundColor: T.colors.grey
  }
})
