import { Ref } from 'react'
import { StyleSheet, ScrollView } from 'react-native'
import T from '@/constants/theme'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import { Cta } from '@/components/ui/Cta'

interface Props {
  ref: Ref<TrueSheet>
  onAdd: (type: 'cooking' | 'available', wantsChef: boolean) => void
}

export const AddSlotModal = ({ ref, onAdd }: Props) => {
  return (
    <TrueSheet
      ref={ref}
      detents={['auto']}
      backgroundColor='transparent'
      elevation={0}
      grabberOptions={{
        height: 4,
        topMargin: 12,
        color: '#DDD',
        adaptive: false
      }}
      style={styles.sheet}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps='handled'
        showsVerticalScrollIndicator={false}
      >
        <FlexContainer dir='column' center gap='sm'>
          <ThemeText
            typo='h3'
            color='greenPrimary'
            style={{ flex: 1, marginBottom: T.spacings.sm }}
          >
            Ajouter un repas
          </ThemeText>
          <Cta
            label='Je souhaite cuisiner !'
            onPress={() => onAdd('cooking', false)}
            style={{ width: 'auto' }}
          />
          {/* <Cta
            label='Je peux cuisiner'
            variant='secondary'
            onPress={() => onAdd('available', false)}
            style={{ width: 'auto' }}
          />
          <Cta
            label="Je veux qu'on cuisine pour moi"
            variant='secondary'
            onPress={() => onAdd('available', true)}
            style={{ width: 'auto' }}
          /> */}
        </FlexContainer>
      </ScrollView>
    </TrueSheet>
  )
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: T.spacings.md,
    paddingBottom: T.spacings.xs
  },
  scroll: {
    flexGrow: 1,
    backgroundColor: T.colors.whiteChill,
    borderRadius: 36,
    paddingTop: T.spacings['xl'],
    paddingBottom: 36
  }
})
