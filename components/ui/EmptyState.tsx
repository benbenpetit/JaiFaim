import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import T from '@/constants/theme'
import { Text, StyleSheet } from 'react-native'

export const EmptyState = ({
  icon,
  title,
  subtitle
}: {
  icon: string
  title: string
  subtitle?: string
}) => {
  return (
    <FlexContainer center gap='lg' style={styles.container}>
      <Text style={{ fontSize: 48 }}>{icon}</Text>
      <FlexContainer center gap='xs'>
        <ThemeText color='greenPrimary' typo='h3' align='center'>
          {title}
        </ThemeText>
        {subtitle && (
          <ThemeText color='greenPrimary' typo='p' align='center'>
            {subtitle}
          </ThemeText>
        )}
      </FlexContainer>
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: T.spacings.xl,
    paddingHorizontal: T.spacings.md
  }
})
