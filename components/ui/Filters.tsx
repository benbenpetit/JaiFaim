import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import { Tag } from '@/components/ui/Tag'
import T from '@/constants/theme'
import { useState } from 'react'
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native'
import type { RecipeFilters } from '@/types'

interface FiltersProps {
  filters: RecipeFilters
  activeTags: string[]
  toggleTag: (tag: string) => void
  removeTag: (tag: string) => void
  collapsed?: boolean
  disabled?: boolean
}

export const Filters = ({
  filters,
  activeTags,
  toggleTag,
  removeTag,
  collapsed,
  disabled
}: FiltersProps) => {
  const [selectedIngredientCat, setSelectedIngredientCat] = useState<string>(
    filters.ingredientGroups[1]?.key ?? 'féculents'
  )

  const currentIngredients =
    filters.ingredientGroups.find((g) => g.key === selectedIngredientCat)
      ?.tags ?? []

  const sortedCurrentIngredients = currentIngredients.sort((a, b) => {
    const aActive = activeTags.includes(a)
    const bActive = activeTags.includes(b)
    if (aActive && !bActive) return -1
    if (!aActive && bActive) return 1
    return a.localeCompare(b)
  })

  return (
    <FlexContainer
      gap='md'
      style={{
        paddingBottom: 2
      }}
    >
      {activeTags.length > 0 &&
        (!collapsed ? (
          <FlexContainer
            dir='row'
            gap='xs'
            style={{ flexWrap: 'wrap', paddingBottom: 4 }}
          >
            {activeTags.map((tag) => (
              <Tag
                key={tag}
                label={tag}
                canDelete
                onPress={() => (!disabled ? removeTag(tag) : undefined)}
                shadow='inner'
                disabled={disabled}
              />
            ))}
          </FlexContainer>
        ) : (
          <View>
            <ScrollView
              horizontal
              bounces={false}
              overScrollMode='never'
              showsHorizontalScrollIndicator={false}
              decelerationRate={0.95}
              disableIntervalMomentum
              scrollEventThrottle={16}
              style={{
                marginHorizontal: -T.spacings.lg,
                paddingHorizontal: T.spacings.lg
              }}
              contentContainerStyle={{
                gap: T.spacings.xs,
                paddingRight: T.spacings.lg * 2,
                paddingBottom: 4
              }}
            >
              {activeTags.map((tag) => (
                <Tag
                  key={tag}
                  label={tag}
                  canDelete
                  onPress={() => (!disabled ? removeTag(tag) : undefined)}
                  variant='secondary'
                  shadow='inner'
                  disabled={disabled}
                />
              ))}
            </ScrollView>
          </View>
        ))}

      {filters.tagGroups.map((group) => (
        <FlexContainer key={group.key} gap='xs'>
          <ThemeText typo='p'>{group.label} :</ThemeText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            bounces={false}
            overScrollMode='never'
            decelerationRate={0.95}
            disableIntervalMomentum
            scrollEventThrottle={16}
            style={{
              marginHorizontal: -T.spacings.lg,
              paddingHorizontal: T.spacings.lg
            }}
            contentContainerStyle={{
              gap: T.spacings.xs,
              paddingRight: T.spacings.lg * 2,
              paddingBottom: 4
            }}
          >
            {group.tags.map((tag) => (
              <Tag
                key={tag}
                label={tag}
                onPress={() => (!disabled ? toggleTag(tag) : undefined)}
                variant={activeTags.includes(tag) ? 'secondary' : 'tertiary'}
                shadow={activeTags.includes(tag) ? 'inner' : 'outer'}
                disabled={disabled}
              />
            ))}
          </ScrollView>
        </FlexContainer>
      ))}

      {filters.ingredientGroups.length > 0 && (
        <FlexContainer gap='xs'>
          <ThemeText typo='p'>Ingrédients :</ThemeText>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            bounces={false}
            overScrollMode='never'
            decelerationRate={0.95}
            disableIntervalMomentum
            scrollEventThrottle={16}
            style={{
              marginHorizontal: -T.spacings.lg,
              paddingHorizontal: T.spacings.lg
            }}
            contentContainerStyle={{
              paddingRight: T.spacings.lg * 2,
              paddingBottom: 4
            }}
          >
            {filters.ingredientGroups.map((group) => (
              <TouchableOpacity
                key={group.key}
                onPress={() =>
                  !disabled ? setSelectedIngredientCat(group.key) : undefined
                }
                activeOpacity={0.75}
                style={[
                  styles.category,
                  {
                    backgroundColor:
                      selectedIngredientCat === group.key
                        ? T.colors.greenSecondary
                        : T.colors.greenSoft
                  }
                ]}
              >
                <ThemeText typo='p'>{group.label}</ThemeText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <FlexContainer dir='row' gap='xs' style={{ flexWrap: 'wrap' }}>
            {sortedCurrentIngredients.map((tag) => (
              <Tag
                key={tag}
                label={tag}
                onPress={() => (!disabled ? toggleTag(tag) : undefined)}
                variant={activeTags.includes(tag) ? 'secondary' : 'tertiary'}
                shadow={activeTags.includes(tag) ? 'inner' : 'outer'}
                disabled={disabled}
              />
            ))}
          </FlexContainer>
        </FlexContainer>
      )}
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  category: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: T.colors.greenSecondary
  }
})

export default Filters
