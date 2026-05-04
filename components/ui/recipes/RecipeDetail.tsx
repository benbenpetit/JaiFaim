import { Suspense, useEffect, useMemo, useState } from 'react'
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Text,
  ScrollViewProps
} from 'react-native'
import { Image } from 'expo-image'
import type { Ingredient, Recipe, RecipeFilters } from '@/types'
import T from '@/constants/theme'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Pencil,
  Trash2,
  X
} from 'lucide-react-native'
import { pickImage } from '@/utils/pick-image'
import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import { Button } from '@/components/ui/Button'
import { ThemeInput } from '@/components/ThemeInput'
import { Cta } from '@/components/ui/Cta'
import { IngredientBox } from '@/components/ui/recipes/IngredientBox'
import { Accent, ACCENTS } from '@/constants/recipe'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useRecipes } from '@/hooks/use-recipes'
import { useLocalSearchParams } from 'expo-router'
import {
  addParamsToIngredient,
  buildFiltersFromRecipes,
  TAG_GROUPS
} from '@/utils/recipes'
import { Expandable } from '@/components/Expandable'
import { Filters } from '@/components/ui/Filters'
import { TagSuggestions } from '@/components/ui/recipes/TagSuggestions'

interface RecipeDetailProps extends ScrollViewProps {
  recipe: Recipe | null
  onSave?: () => void
  canGoBack?: boolean
  onGoBack?: () => void
  canDelete?: boolean
  onDelete?: () => void
}

export const RecipeDetail = ({
  recipe,
  onSave,
  canGoBack,
  onGoBack,
  canDelete,
  onDelete,
  style,
  ...rest
}: RecipeDetailProps) => {
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const { updateRecipe } = useRecipes(groupId)

  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  const [image, setImage] = useState<string | undefined>(undefined)
  const [imageSize, setImageSize] = useState<{
    width: number
    height: number
  } | null>(null)

  const [title, setTitle] = useState('')
  const [errorTitleText, setErrorTitleText] = useState<string | undefined>()

  const [accent, setAccent] = useState<Accent>(ACCENTS[0])

  const [description, setDescription] = useState('')

  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showTagSuggestions, setShowTagSuggestions] = useState(false)
  const [activeTags, setActiveTags] = useState<string[]>([])

  const [ingredients, setIngredients] = useState<Ingredient[]>([])

  const [instructions, setInstructions] = useState('')

  const [recipeRestoreSnapshot, setRecipeRestoreSnapshot] =
    useState<Recipe | null>(null)

  const setDefaultFields = (recipe: Recipe | null) => {
    if (!recipe) return
    setImage(recipe.thumbnail ?? undefined)
    setTitle(recipe.title)
    setAccent(ACCENTS.find((a) => a.id === recipe.colorId) || ACCENTS[0])
    setDescription(recipe.description ?? '')
    setActiveTags(recipe.tags ?? [])
    setInstructions(recipe.instructions ?? '')
    setIngredients(
      recipe.ingredients.length > 0
        ? recipe.ingredients
        : [{ name: '', quantity: '', normalized: '', category: '' }]
    )
  }

  useEffect(() => {
    setDefaultFields(recipe)
  }, [recipe])

  const handlePickImage = async () => {
    const result = await pickImage()
    if (!result?.canceled) {
      if (result) {
        setImage(result.assets[0].uri)
        setImageSize({
          width: result.assets[0].width,
          height: result.assets[0].height
        })
      }
    }
  }

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorTitleText('Le titre ne peut pas être vide')
      return
    }

    if (!recipe) return
    setErrorTitleText(undefined)
    setIsSaving(true)
    setIsEditing(false)

    const completedIngredients = ingredients
      .filter((i) => i.name.trim())
      .map(addParamsToIngredient)

    setIngredients(completedIngredients)

    let compressedImage: string | null = null
    if (image && imageSize) {
      const { width, height } = imageSize

      const size = Math.min(width, height)
      const originX = Math.floor((width - size) / 2)
      const originY = Math.floor((height - size) / 2)

      const context = ImageManipulator.manipulate(image)
      context.crop({ originX, originY, width: size, height: size })
      context.resize({ width: 600, height: 600 })

      const rendered = await context.renderAsync()
      const saved = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.8,
        base64: true
      })
      compressedImage = `data:image/jpeg;base64,${saved.base64}`
    }

    setImage(compressedImage ?? recipe?.thumbnail)

    try {
      await updateRecipe(recipe.id, {
        title: title.trim() || 'Sans titre',
        description: description.trim(),
        thumbnail: compressedImage ?? recipe?.thumbnail,
        tags: sortedActiveTags,
        ingredients: completedIngredients,
        instructions: instructions.trim(),
        colorId: accent.id
      })
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setIsSaving(false)
      onSave?.()
    }
  }

  const handleDelete = () => {
    Alert.alert('🚨 Suppression', `Retirer "${recipe?.title}" ?`, [
      { text: 'Annuler' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          if (onDelete) onDelete()
        }
      }
    ])
  }

  const handleEdit = () => {
    setRecipeRestoreSnapshot({
      ...recipe!,
      title,
      colorId: accent.id,
      description,
      thumbnail: image ?? '',
      ingredients,
      instructions
    })
    setIsEditing(true)
  }

  const filters = buildFiltersFromRecipes()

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

  const restoreToSnapshot = () => {
    setIsEditing(false)
    setErrorTitleText(undefined)
    if (!recipeRestoreSnapshot) return
    setImage(recipeRestoreSnapshot.thumbnail ?? undefined)
    setAccent(
      ACCENTS.find((a) => a.id === recipeRestoreSnapshot.colorId) || ACCENTS[0]
    )
    setTitle(recipeRestoreSnapshot.title)
    setDescription(recipeRestoreSnapshot.description ?? '')
    setActiveTags(recipeRestoreSnapshot.tags ?? [])
    setSearch('')
    setShowFilters(false)
    setShowTagSuggestions(false)
    setIngredients(
      recipeRestoreSnapshot.ingredients.length > 0
        ? recipeRestoreSnapshot.ingredients
        : [{ name: '', quantity: '', normalized: '', category: '' }]
    )
    setInstructions(recipeRestoreSnapshot.instructions)
  }

  const canAddIngredient = useMemo(
    () => !isSaving && isEditing,
    [isSaving, isEditing]
  )

  return (
    <ScrollView
      contentContainerStyle={[styles.scroll, style]}
      keyboardShouldPersistTaps='handled'
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled
      {...rest}
    >
      <FlexContainer dir='column' fill gap='md'>
        <View style={styles.cover}>
          <TouchableOpacity
            onPress={handlePickImage}
            activeOpacity={0.8}
            disabled={!isEditing}
          >
            <Image
              source={
                image
                  ? { uri: image }
                  : require('@/assets/images/recipe-placeholder.jpg')
              }
              style={{
                ...styles.coverImg,
                width: 500,
                maxWidth: '100%',
                borderColor: accent.color
              }}
              contentFit='cover'
            />
            {isSaving && (
              <ActivityIndicator
                size='large'
                color={accent.isInverted ? T.colors.white : T.colors.darkChill}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: [{ translateX: -25 }, { translateY: -25 }]
                }}
              />
            )}
          </TouchableOpacity>
          <View
            style={[styles.titleContainer, { backgroundColor: accent.color }]}
          >
            {isEditing ? (
              <TextInput
                scrollEnabled={false}
                style={[
                  styles.coverTitleInput,
                  {
                    color: accent.isInverted
                      ? T.colors.white
                      : T.colors.darkChill
                  }
                ]}
                value={title}
                onChangeText={setTitle}
                placeholder='Titre'
                cursorColor={
                  accent.isInverted ? T.colors.white : T.colors.darkChill
                }
                placeholderTextColor={
                  accent.isInverted
                    ? 'rgba(255, 255, 255, 0.8)'
                    : 'rgba(0, 0, 0, 0.8)'
                }
              />
            ) : (
              <Text
                style={[
                  styles.coverTitle,
                  {
                    color: accent.isInverted
                      ? T.colors.white
                      : T.colors.darkChill
                  }
                ]}
                numberOfLines={1}
              >
                {title || 'Sans titre'}
              </Text>
            )}
          </View>
          {canGoBack && (
            <Button
              icon={ChevronLeft}
              onPress={() => onGoBack?.()}
              shadow='outer'
              variant='inverted'
              size='2xxl'
              style={styles.goBackButton}
            />
          )}
          <FlexContainer dir='row' gap='xs' style={styles.coverButtons}>
            {isEditing ? (
              <>
                <Button
                  icon={X}
                  onPress={restoreToSnapshot}
                  shadow='outer'
                  variant='inverted'
                  size='2xxl'
                />
                <Button
                  icon={Check}
                  onPress={handleSave}
                  shadow='outer'
                  variant='inverted'
                  size='2xxl'
                />
              </>
            ) : (
              <>
                {canDelete && (
                  <Button
                    icon={Trash2}
                    onPress={handleDelete}
                    shadow='outer'
                    variant='inverted'
                    size='2xxl'
                  />
                )}
                <Button
                  icon={Pencil}
                  onPress={handleEdit}
                  shadow='outer'
                  variant='inverted'
                  size='2xxl'
                />
              </>
            )}
          </FlexContainer>
          {!!errorTitleText && (
            <ThemeText
              color='red'
              typo='pp'
              style={{ marginTop: T.spacings.xs }}
            >
              {errorTitleText}
            </ThemeText>
          )}
        </View>
        {isEditing && (
          <ScrollView
            horizontal
            overScrollMode='never'
            showsHorizontalScrollIndicator={false}
            style={{
              marginHorizontal: -T.spacings.lg,
              paddingHorizontal: T.spacings.lg
            }}
            contentContainerStyle={styles.accentsList}
          >
            {ACCENTS.map((a) => (
              <TouchableOpacity
                key={a.color}
                onPress={() => setAccent(a)}
                activeOpacity={0.8}
                disabled={!isEditing || isSaving}
                style={[styles.accent, { backgroundColor: a.color }]}
              />
            ))}
          </ScrollView>
        )}
        <ThemeInput
          placeholder='Description'
          value={description}
          onChangeText={setDescription}
          disabled={isSaving || !isEditing}
          lines={4}
          style={{ minHeight: 70, textAlignVertical: 'top' }}
        />
        <FlexContainer fill>
          <FlexContainer dir='row' gap='sm'>
            <View style={{ flex: 1, position: 'relative' }}>
              <View
                style={[
                  styles.searchContainer,
                  (isSaving || !isEditing) && {
                    backgroundColor: T.colors.greySoft
                  }
                ]}
              >
                <TextInput
                  style={styles.searchInput}
                  value={search}
                  onChangeText={setSearch}
                  placeholder='Tag'
                  placeholderTextColor={'#668D77'}
                  editable={!isSaving && isEditing}
                  onBlur={() => setShowTagSuggestions(false)}
                  onFocus={() => setShowTagSuggestions(true)}
                />
              </View>
              {search.length > 0 && showTagSuggestions && (
                <TagSuggestions
                  search={search}
                  tags={TAG_GROUPS.flatMap((g) => g.tags)}
                  activeTags={activeTags}
                  onSelect={(tag: string) => {
                    toggleTag(tag)
                    setSearch('')
                  }}
                />
              )}
            </View>
            <Button
              icon={showFilters ? ChevronUp : ChevronDown}
              onPress={() => setShowFilters((prev) => !prev)}
              variant={showFilters ? 'secondary' : 'tertiary'}
              size='3xl'
              shadow={showFilters ? 'inner' : 'outer'}
              square
            />
          </FlexContainer>
          <Expandable
            expanded={showFilters}
            expandDuration={340}
            collapseDuration={320}
            collapsedHeight={activeTags.length > 0 ? 28 + T.spacings.md : 0}
            easing={T.easings.speedy}
            style={{ paddingTop: T.spacings.sm }}
          >
            {(showFilters || activeTags.length > 0) && (
              <Suspense
                fallback={<ActivityIndicator color={T.colors.greenPrimary} />}
              >
                <Filters
                  filters={filters}
                  activeTags={sortedActiveTags}
                  toggleTag={toggleTag}
                  removeTag={removeTag}
                  collapsed={!showFilters}
                  disabled={isSaving || !isEditing}
                />
              </Suspense>
            )}
          </Expandable>
        </FlexContainer>
        {(isEditing || ingredients.length > 0) && (
          <FlexContainer gap='xs'>
            <ThemeText typo='p'>Ingrédients</ThemeText>
            <View style={styles.ingredientsList}>
              {ingredients.map((ingredient, i) => (
                <View key={i} style={styles.ingredientChild}>
                  <IngredientBox
                    ingredient={ingredient}
                    onChange={(updated) => {
                      setIngredients((prev) =>
                        prev.map((ing, j) => (j === i ? updated : ing))
                      )
                    }}
                    onRemove={() => {
                      setIngredients((prev) => prev.filter((_, j) => j !== i))
                    }}
                    disabled={isSaving || !isEditing}
                    style={{ flex: 1 }}
                  />
                </View>
              ))}

              {isEditing && (
                <View style={styles.ingredientChild}>
                  <Cta
                    label='Ajouter'
                    onPress={() => {
                      setIngredients((prev) => [
                        ...prev,
                        {
                          name: '',
                          quantity: '',
                          normalized: '',
                          category: ''
                        }
                      ])
                    }}
                    variant={canAddIngredient ? 'secondary' : 'tertiary'}
                    disabled={!canAddIngredient}
                    style={{ flex: 1, paddingVertical: 0 }}
                  />
                </View>
              )}
            </View>
          </FlexContainer>
        )}
        <FlexContainer gap='xs'>
          <ThemeText typo='p'>Instructions</ThemeText>
          <ThemeInput
            value={instructions}
            onChangeText={setInstructions}
            placeholder='1. Se laver les mains !'
            lines={999}
            disabled={isSaving || !isEditing}
            style={{ minHeight: 200, textAlignVertical: 'top' }}
          />
        </FlexContainer>
      </FlexContainer>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    backgroundColor: T.colors.whiteChill,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingTop: T.spacings.lg,
    paddingBottom: T.spacings['4xl']
  },
  cover: {
    position: 'relative'
  },
  coverImg: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: 186,
    borderWidth: 10
  },
  titleContainer: {
    height: 48,
    borderRadius: 24,
    marginTop: -24,
    paddingHorizontal: T.spacings.md,
    display: 'flex',
    justifyContent: 'center'
  },
  coverTitleInput: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    lineHeight: 24,
    verticalAlign: 'middle',
    textAlignVertical: 'center',
    padding: 0,
    margin: 0
  },
  coverTitle: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    lineHeight: 24,
    verticalAlign: 'middle',
    textAlignVertical: 'center'
  },
  goBackButton: {
    position: 'absolute',
    top: 18,
    left: 18,
    padding: 0,
    paddingLeft: 8,
    paddingRight: 10
  },
  coverButtons: {
    width: 'auto',
    position: 'absolute',
    top: 18,
    right: 18
  },
  accentsList: {
    display: 'flex',
    flexDirection: 'row',
    gap: T.spacings.xs,
    paddingRight: T.spacings.lg * 2
  },
  accent: {
    width: 36,
    height: 36,
    borderRadius: '50%'
  },
  searchContainer: {
    borderRadius: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: T.colors.greyGreen
  },
  searchInput: {
    height: 48,
    color: T.colors.greenPrimary,
    ...T.typos.p
  },
  ingredientsList: {
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -T.spacings.sm / 2,
    marginBottom: -T.spacings.xs
  },
  ingredientChild: {
    width: '50%',
    height: 44,
    paddingHorizontal: T.spacings.sm / 2,
    marginBottom: T.spacings.xs
  }
})
