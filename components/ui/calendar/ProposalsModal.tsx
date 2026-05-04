import { Ref, useState } from 'react'
import { StyleSheet, FlatList } from 'react-native'
import T from '@/constants/theme'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import { Recipe } from '@/types'
import { FlexContainer } from '@/components/FlexContainer'
import { RecipeCard } from '@/components/ui/recipes/RecipeCard'
import Animated, {
  withTiming,
  useAnimatedStyle,
  useSharedValue
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { RecipeDetail } from '@/components/ui/recipes/RecipeDetail'
import { ThemeText } from '@/components/ThemeText'
import { EmptyState } from '@/components/ui/EmptyState'

interface ProposalsModalProps {
  ref: Ref<TrueSheet>
  proposedRecipes?: Recipe[]
  onConfirm: (recipeId: string) => void
}

export const ProposalsModal = ({
  ref,
  proposedRecipes,
  onConfirm
}: ProposalsModalProps) => {
  const [showList, setShowList] = useState(true)
  const [detail, setDetail] = useState<Recipe | null>(null)
  const [extended, setExtended] = useState(false)

  const listOpacity = useSharedValue(1)
  const detailOpacity = useSharedValue(0)

  const listStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value
  }))

  const detailStyle = useAnimatedStyle(() => ({
    opacity: detailOpacity.value
  }))

  const reset = () => {
    detailOpacity.value = withTiming(0, { duration: 0 })
    listOpacity.value = withTiming(1, { duration: 0 })
    setDetail(null)
    setShowList(true)
  }

  return (
    <TrueSheet
      ref={ref}
      detents={[extended ? 0.8 : 0.6]}
      backgroundColor={T.colors.whiteChill}
      cornerRadius={36}
      grabber={false}
      elevation={0}
      scrollable
      scrollableOptions={{
        keyboardScrollOffset: 32
      }}
      onDidDismiss={reset}
    >
      {showList && (
        <Animated.View style={[{ flex: 1 }, listStyle]}>
          <FlexContainer gap='md' fill style={styles.container}>
            <ThemeText typo='h3' color='greenPrimary'>
              Choisir un repas
            </ThemeText>
            <FlatList
              data={proposedRecipes}
              keyExtractor={(r) => r.id}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
              style={{
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 0
              }}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: T.spacings.md }
              ]}
              renderItem={({ item: recipe }) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  onPress={() => {
                    setExtended(true)
                    setDetail(recipe)
                    listOpacity.value = withTiming(
                      0,
                      { duration: 100 },
                      (finished) => {
                        if (finished) {
                          scheduleOnRN(setShowList, false)
                        }
                      }
                    )
                    detailOpacity.value = withTiming(1, { duration: 280 })
                  }}
                  showValidateButton
                  onValidate={() => onConfirm(recipe.id)}
                />
              )}
              ListEmptyComponent={
                <EmptyState
                  icon='🔦'
                  title={'Aucune recette trouvée'}
                  subtitle={`Attends que le chef ajoute des propositions`}
                />
              }
            />
          </FlexContainer>
        </Animated.View>
      )}
      {detail && (
        <Animated.View
          pointerEvents={detail ? 'auto' : 'none'}
          style={[styles.overlay, detailStyle]}
        >
          <FlexContainer dir='column' gap='md' fill>
            <RecipeDetail
              recipe={detail}
              canGoBack
              onGoBack={() => {
                setExtended(false)
                setShowList(true)
                listOpacity.value = withTiming(1, { duration: 280 })
                detailOpacity.value = withTiming(
                  0,
                  { duration: 100 },
                  (finished) => {
                    if (finished) {
                      scheduleOnRN(setDetail, null)
                    }
                  }
                )
              }}
              style={{ paddingTop: T.spacings.xl }}
            />
          </FlexContainer>
        </Animated.View>
      )}
    </TrueSheet>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingTop: T.spacings['xl'],
    paddingHorizontal: T.spacings.lg
  },
  listContent: {
    gap: T.spacings.sm
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: T.colors.whiteChill,
    paddingHorizontal: T.spacings.lg,
    zIndex: 1
  }
})
