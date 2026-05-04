import { Ref } from 'react'
import type { Recipe } from '@/types'
import T from '@/constants/theme'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import { RecipeDetail } from '@/components/ui/recipes/RecipeDetail'

interface Props {
  ref: Ref<TrueSheet>
  recipe: Recipe | null
  onSave?: () => void
  canDelete?: boolean
  onDelete?: () => void
}

export const RecipeDetailModal = ({
  ref,
  recipe,
  onSave,
  canDelete,
  onDelete
}: Props) => {
  return (
    <TrueSheet
      ref={ref}
      detents={[0.9]}
      backgroundColor={T.colors.whiteChill}
      cornerRadius={36}
      grabber={false}
      elevation={0}
      draggable={false}
      scrollable
      scrollableOptions={{
        keyboardScrollOffset: 64
      }}
      style={{
        paddingHorizontal: T.spacings.lg
      }}
    >
      <RecipeDetail
        recipe={recipe}
        onSave={onSave}
        canDelete={canDelete}
        onDelete={onDelete}
      />
    </TrueSheet>
  )
}
