import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import { Button } from '@/components/ui/Button'
import { Cta } from '@/components/ui/Cta'
import { AllRecipes } from '@/components/ui/recipes/AllRecipes'
import T from '@/constants/theme'
import { useGroup } from '@/contexts/GroupContext'
import { Recipe, Slot } from '@/types'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import { ChevronLeft, Plus } from 'lucide-react-native'
import { Ref, useState } from 'react'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming
} from 'react-native-reanimated'
import { Dimensions, StyleSheet, View } from 'react-native'
import { RecipeDetail } from '@/components/ui/recipes/RecipeDetail'
import { RecipeCard } from '@/components/ui/recipes/RecipeCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { scheduleOnRN } from 'react-native-worklets'

const { width: SCREEN_WIDTH } = Dimensions.get('window')
const EASING = T.easings.speedy
const DURATION = 300

interface SlotModalProps {
  ref: Ref<TrueSheet>
  slot: Slot | null
  isMySlot: boolean
  onSubmitProposals: (recipeIds: string[]) => void
}

export const SlotModal = ({
  ref,
  slot,
  isMySlot,
  onSubmitProposals
}: SlotModalProps) => {
  const { recipes } = useGroup()
  const [detail, setDetail] = useState<Recipe | null>(null)
  const [showRecipesList, setShowRecipesList] = useState(false)
  const [showDetail, setShowDetail] = useState(false)

  const [selectedRecipes, setSelectedRecipes] = useState<Recipe[]>(
    recipes.filter((r) => slot?.proposedRecipeIds.includes(r.id))
  )

  const translateX = useSharedValue(0)
  const recipesListOpacity = useSharedValue(0)
  const detailOpacity = useSharedValue(0)
  const currentScreen = useSharedValue(0)

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }]
  }))

  const recipesListStyle = useAnimatedStyle(() => ({
    opacity: recipesListOpacity.value
  }))

  const detailStyle = useAnimatedStyle(() => ({
    opacity: detailOpacity.value,
    transform: [
      {
        translateY: (1 - detailOpacity.value) * 10
      }
    ]
  }))

  const navigateTo = (screen: 'list' | 'detail', prevScreen: number) => {
    if (screen === 'detail') {
      currentScreen.value = 2
      setShowDetail(true)
      recipesListOpacity.value = withTiming(
        0,
        { duration: prevScreen === 0 ? 0 : 100 },
        (finished) => {
          if (finished) {
            scheduleOnRN(setShowRecipesList, false)
          }
        }
      )
      detailOpacity.value = withTiming(1, {
        duration: prevScreen === 0 ? 0 : 280
      })
    } else if (screen === 'list') {
      currentScreen.value = 1
      setShowRecipesList(true)
      recipesListOpacity.value = 1
    }
    translateX.value = withTiming(-SCREEN_WIDTH, {
      duration: DURATION,
      easing: EASING
    })
  }

  const navigateBack = () => {
    if (showDetail) {
      currentScreen.value = 1
      setShowRecipesList(true)
      detailOpacity.value = withTiming(0, { duration: 100 }, (finished) => {
        if (finished) {
          scheduleOnRN(setShowDetail, false)
        }
      })
      recipesListOpacity.value = 1
    } else {
      currentScreen.value = 0
      translateX.value = withTiming(
        0,
        {
          duration: DURATION,
          easing: EASING
        },
        (finished) => {
          if (finished) {
            scheduleOnRN(setShowRecipesList, false)
          }
        }
      )
    }
  }

  const handleRecipeSelect = (recipe: Recipe) => {
    setSelectedRecipes((prev) => {
      if (prev.some((r) => r.id === recipe.id)) {
        return prev.filter((r) => r.id !== recipe.id)
      } else {
        return [...prev, recipe]
      }
    })
    navigateBack()
  }

  const getShowCta = () => {
    if (!slot) return false
    const currentProposedIds = selectedRecipes.map((r) => r.id)
    const hasChanges =
      currentProposedIds.length !== slot.proposedRecipeIds.length ||
      !currentProposedIds.every((id) => slot.proposedRecipeIds.includes(id))
    return hasChanges
  }

  const getCtaLabel = () => {
    if (slot?.proposedRecipeIds.length) {
      return `Mettre à jour les propositions`
    }
    return 'Envoyer les propositions'
  }

  const init = () => {
    setSelectedRecipes(
      recipes.filter((r) => slot?.proposedRecipeIds.includes(r.id))
    )
  }

  const reset = () => {
    translateX.value = 0
    detailOpacity.value = 0
    recipesListOpacity.value = 0
    setDetail(null)
    setSelectedRecipes([])
    setShowDetail(false)
    setShowRecipesList(false)
  }

  return (
    <TrueSheet
      ref={ref}
      detents={[0.9]}
      backgroundColor={T.colors.whiteChill}
      cornerRadius={36}
      grabber={false}
      elevation={0}
      scrollable
      scrollableOptions={{
        keyboardScrollOffset: 32
      }}
      onWillPresent={init}
      onDidDismiss={reset}
      draggable={false}
    >
      <View style={{ overflow: 'hidden', flex: 1 }}>
        <Animated.View
          style={[
            {
              flexDirection: 'row',
              width: SCREEN_WIDTH * 2,
              flex: 1
            },
            slideStyle
          ]}
        >
          <View style={styles.screen}>
            <FlexContainer dir='column' gap='md' fill>
              <FlexContainer dir='row' center>
                <ThemeText typo='h3' color='greenPrimary' style={{ flex: 1 }}>
                  Propositions de repas
                </ThemeText>
                <Button
                  icon={Plus}
                  size='2xxl'
                  onPress={() => navigateTo('list', 0)}
                  square
                  shadow='outer'
                  variant='tertiary'
                />
              </FlexContainer>
              {selectedRecipes.length === 0 ? (
                <EmptyState
                  icon='🔦'
                  title='Aucune proposition visible'
                  subtitle='Commence à sélectionner des recettes pour les voir apparaître ici'
                />
              ) : (
                <FlexContainer dir='column' gap='sm'>
                  {selectedRecipes.map((recipe) => (
                    <RecipeCard
                      key={recipe.id}
                      recipe={recipe}
                      onPress={() => {
                        setDetail(recipe)
                        navigateTo('detail', 0)
                      }}
                      isSelected
                      showSelectButton={isMySlot}
                      onSelectPress={() => handleRecipeSelect(recipe)}
                    />
                  ))}
                </FlexContainer>
              )}
              {getShowCta() && (
                <Cta
                  label={getCtaLabel()}
                  onPress={() =>
                    onSubmitProposals(selectedRecipes.map((r) => r.id))
                  }
                  variant='primary'
                />
              )}
            </FlexContainer>
          </View>
          <View style={styles.screen}>
            {showRecipesList && (
              <Animated.View style={[{ flex: 1 }, recipesListStyle]}>
                <FlexContainer dir='column' gap='md' fill>
                  <FlexContainer dir='row' gap='xs' center>
                    <Button
                      icon={ChevronLeft}
                      onPress={navigateBack}
                      variant='secondary'
                      shadow='outer'
                      size='xl'
                      style={{ paddingLeft: 5, paddingRight: 6 }}
                    />
                    <ThemeText
                      typo='h3'
                      color='greenPrimary'
                      style={{ flex: 1 }}
                    >
                      Choisir une recette
                    </ThemeText>
                  </FlexContainer>
                  <AllRecipes
                    recipes={recipes}
                    selectedRecipes={selectedRecipes}
                    onRecipePress={(recipe) => {
                      setDetail(recipe)
                      navigateTo('detail', 1)
                    }}
                    showSelectButton
                    onSelectPress={(recipe) => handleRecipeSelect(recipe)}
                    extraPadding={T.spacings.xl}
                  />
                </FlexContainer>
              </Animated.View>
            )}
            {showDetail && (
              <Animated.View
                pointerEvents={detail ? 'auto' : 'none'}
                style={[styles.overlay, detailStyle]}
              >
                <FlexContainer dir='column' gap='md' fill>
                  <RecipeDetail
                    recipe={detail}
                    canGoBack
                    onGoBack={navigateBack}
                    style={{ paddingTop: T.spacings.xl }}
                  />
                </FlexContainer>
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </View>
    </TrueSheet>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: SCREEN_WIDTH,
    paddingTop: T.spacings.xl,
    paddingHorizontal: T.spacings.lg
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: T.colors.whiteChill,
    paddingHorizontal: T.spacings.lg
  },
  listContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: T.spacings.sm,
    paddingBottom: T.spacings.lg
  }
})
