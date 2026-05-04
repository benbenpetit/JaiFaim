import { useMemo, useState } from 'react'
import { TextInput, StyleSheet, FlatList } from 'react-native'
import { Button } from '@/components/ui/Button'
import { FlexContainer } from '@/components/FlexContainer'
import { RecipeCard } from '@/components/ui/recipes/RecipeCard'
import { EmptyState } from '@/components/ui/EmptyState'
import { Expandable } from '@/components/Expandable'
import type { Recipe, RecipeFilters } from '@/types'
import T from '@/constants/theme'
import { Filter, Plus } from 'lucide-react-native'
import { Filters } from '@/components/ui/Filters'
import { buildFiltersFromRecipes } from '@/utils/recipes'

interface AllRecipesProps {
  recipes: Recipe[]
  selectedRecipes?: Recipe[]
  onAddButtonPress?: () => void
  onRecipePress: (item: Recipe) => void
  showSelectButton?: boolean
  onSelectPress?: (recipe: Recipe) => void
  extraPadding?: number
}

export const AllRecipes = ({
  recipes,
  selectedRecipes = [],
  onAddButtonPress,
  onRecipePress,
  showSelectButton,
  onSelectPress,
  extraPadding
}: AllRecipesProps) => {
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [activeTags, setActiveTags] = useState<string[]>([])

  const filtered = recipes.filter((r) => {
    const matchSearch =
      !search || r.title.toLowerCase().includes(search.toLowerCase())

    const matchTags = activeTags.every(
      (tag) =>
        r.tags.includes(tag) ||
        r.ingredients.some((i) => i.normalized === tag || i.category === tag)
    )

    return matchSearch && matchTags
  })

  const filters = buildFiltersFromRecipes(recipes)

  const removeTag = (tag: string) => {
    setActiveTags((prev) => prev.filter((t) => t !== tag))
  }

  const toggleTag = (tag: string) => {
    setActiveTags((prev) => {
      const isActive = prev.includes(tag)

      if (isActive) {
        return prev.filter((t) => t !== tag)
      }

      const group = filters.tagGroups.find((g) => g.tags.includes(tag))

      if (group) {
        const isExclusive = group.key === 'temps'

        if (isExclusive) {
          const filtered = prev.filter((t) => !group.tags.includes(t))
          return [...filtered, tag]
        }
      }

      return [...prev, tag]
    })
  }

  const sortActiveTags = (activeTags: string[], filters: RecipeFilters) => {
    const orderMap = new Map<string, number>()

    filters.tagGroups.forEach((group, groupIndex) => {
      group.tags.forEach((tag) => {
        orderMap.set(tag, groupIndex)
      })
    })

    filters.ingredientGroups.forEach((group, groupIndex) => {
      group.tags.forEach((tag) => {
        orderMap.set(tag, filters.tagGroups.length + groupIndex)
      })
    })

    return [...activeTags].sort((a, b) => {
      const orderA = orderMap.get(a) ?? 999
      const orderB = orderMap.get(b) ?? 999

      return orderA - orderB
    })
  }

  const sortedActiveTags = useMemo(
    () => sortActiveTags(activeTags, filters),
    [activeTags, filters]
  )

  return (
    <FlexContainer fill>
      <FlexContainer dir='row' gap='sm'>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder='recherche...'
          placeholderTextColor={'#668D77'}
        />
        <Button
          icon={Filter}
          onPress={() => setShowFilters((prev) => !prev)}
          variant={showFilters ? 'secondary' : 'tertiary'}
          size='3xl'
          shadow={showFilters ? 'inner' : 'outer'}
          square
        />
        {onAddButtonPress && (
          <Button
            icon={Plus}
            onPress={onAddButtonPress}
            variant='tertiary'
            size='3xl'
            shadow='outer'
            square
          />
        )}
      </FlexContainer>
      <Expandable
        expanded={showFilters}
        expandDuration={340}
        collapseDuration={320}
        collapsedHeight={activeTags.length > 0 ? 28 + T.spacings.md : 0}
        easing={T.easings.speedy}
        style={{ paddingTop: T.spacings.sm }}
      >
        <Filters
          filters={filters}
          activeTags={sortedActiveTags}
          toggleTag={toggleTag}
          removeTag={removeTag}
          collapsed={!showFilters}
        />
      </Expandable>
      <FlatList
        data={filtered}
        keyExtractor={(r) => r.id}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        style={{
          marginTop: T.spacings.md,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          padding: 0
        }}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: extraPadding }
        ]}
        renderItem={({ item }) => (
          <RecipeCard
            recipe={item}
            onPress={() => {
              onRecipePress(item)
            }}
            showSelectButton={showSelectButton}
            isSelected={!!selectedRecipes.find((r) => r.id === item.id)}
            onSelectPress={() => onSelectPress?.(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon='🔦'
            title={search ? 'Aucune recette trouvée' : 'Aucune recette'}
            subtitle={
              search
                ? `Trop de filtres tue le filtre !`
                : `Commence à ajouter des recettes pour les voir apparaître ici`
            }
          />
        }
      />
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  listContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: T.spacings.sm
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
