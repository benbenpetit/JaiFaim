import { useRef, useState } from 'react'
import { View, StyleSheet } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useGroup } from '@/contexts/GroupContext'
import { useRecipes } from '@/hooks/use-recipes'
import { AddRecipeModal, RecipeDetailModal, AllRecipes } from '@/components'
import type { Recipe } from '@/types'
import T from '@/constants/theme'
import { TrueSheet } from '@lodev09/react-native-true-sheet'

// const ALL_TAGS = [
//   '<30mins',
//   '<60mins',
//   '<90mins',
//   '<120mins',
//   'végé',
//   'vegan',
//   'hiver',
//   'été',
//   'spicy',
//   'healthy',
//   'gourmand',
//   'fromages',
//   'facile'
// ]

const RecettesScreen = () => {
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const { recipes } = useGroup()
  const { addRecipe, deleteRecipe } = useRecipes(groupId)

  const [detail, setDetail] = useState<Recipe | null>(null)

  const handleClose = () => {
    setDetail(null)
    recipeDetailModalRef.current?.dismiss()
  }

  const handleDelete = async (recipe: Recipe | null) => {
    if (!recipe) return
    handleClose()
    const timeout = setTimeout(async () => {
      await deleteRecipe(recipe.id)
    }, 300)
    return () => clearTimeout(timeout)
  }

  const addRecipeModalRef = useRef<TrueSheet>(null)
  const recipeDetailModalRef = useRef<TrueSheet>(null)

  return (
    <View style={styles.scrollView}>
      <View style={styles.container}>
        <AllRecipes
          recipes={recipes}
          onAddButtonPress={() => addRecipeModalRef.current?.present()}
          onRecipePress={(item) => {
            setDetail(item)
            recipeDetailModalRef.current?.present()
          }}
          extraPadding={T.spacings['2xl']}
        />

        <AddRecipeModal
          ref={addRecipeModalRef}
          onSubmit={async (data) => {
            await addRecipe(data)
          }}
          onClose={() => addRecipeModalRef.current?.dismiss()}
        />

        <RecipeDetailModal
          ref={recipeDetailModalRef}
          recipe={detail}
          canDelete
          onDelete={() => handleDelete(detail)}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: T.colors.whiteChill,
    boxShadow: '0px 0px 10px -4px rgba(0, 0, 0, 0.12)',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36
  },
  container: {
    flex: 1,
    paddingHorizontal: T.spacings.lg,
    paddingTop: T.spacings.xl
  },
  listContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: T.spacings.sm,
    paddingBottom: T.spacings['3xl']
  },
  searchInput: {
    flex: 1,
    borderRadius: 6,
    paddingHorizontal: 14,
    color: T.colors.greenPrimary,
    ...T.typos.p,
    borderWidth: 1,
    borderColor: T.colors.greyGreen
  }
})

export default RecettesScreen
