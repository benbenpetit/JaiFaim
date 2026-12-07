import { lazy, Ref, Suspense, useMemo, useState } from 'react'
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Text
} from 'react-native'
import { Image } from 'expo-image'
import { fetchTikTokOEmbed, extractRecipeWithGemini } from '@/hooks/use-recipes'
import type { Ingredient, Recipe, RecipeFilters } from '@/types'
import T from '@/constants/theme'
import { ChevronDown, ChevronUp, Save } from 'lucide-react-native'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import { pickImage } from '@/utils/pick-image'
import { SaveFormat, ImageManipulator } from 'expo-image-manipulator'
import { recipePlaceholderBase64 } from '@/constants/base64-placeholder'
import { FlexContainer } from '@/components/FlexContainer'
import { ThemeText } from '@/components/ThemeText'
import { Button } from '@/components/ui/Button'
import { ThemeInput } from '@/components/ThemeInput'
import { Cta } from '@/components/ui/Cta'
import { IngredientBox } from '@/components/ui/recipes/IngredientBox'
import { Accent, ACCENTS } from '@/constants/recipe'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import * as Clipboard from 'expo-clipboard'
import {
  addParamsToIngredient,
  buildFiltersFromRecipes,
  TAG_GROUPS
} from '@/utils/recipes'
import { Expandable } from '@/components/Expandable'
import { TagSuggestions } from '@/components/ui/recipes/TagSuggestions'

const Filters = lazy(() => import('@/components/ui/Filters'))

interface Props {
  ref: Ref<TrueSheet>
  onClose: () => void
  onSubmit: (
    data: Omit<Recipe, 'id' | 'addedBy' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>
}

type Step = 'form' | 'loading_oembed' | 'loading_gemini' | 'review'

export const AddRecipeModal = ({ ref, onClose, onSubmit }: Props) => {
  const [step, setStep] = useState<Step>('form')
  const [tiktokUrl, setTiktokUrl] = useState('')

  const [image, setImage] = useState<string | null>(null)
  const [imageSize, setImageSize] = useState<{
    width: number
    height: number
  } | null>(null)

  const [title, setTitle] = useState('')
  const [errorTitleText, setErrorTitleText] = useState<string | undefined>(
    undefined
  )

  const [accent, setAccent] = useState<Accent>(
    ACCENTS[Math.floor(Math.random() * ACCENTS.length)]
  )

  const [description, setDescription] = useState('')

  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showTagSuggestions, setShowTagSuggestions] = useState(false)
  const [activeTags, setActiveTags] = useState<string[]>([])

  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { name: '', quantity: '', normalized: '', category: '' }
  ])

  const [instructions, setInstructions] = useState<string>('')

  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isLoading = step === 'loading_oembed' || step === 'loading_gemini'

  const [isTiktokModalVisible, setTiktokModalVisible] = useState(false)
  const [isFocused, setIsFocused] = useState(false)

  const modalOpacity = useSharedValue(0)
  const modalStyle = useAnimatedStyle(() => ({
    opacity: modalOpacity.value
  }))
  const contentOpacity = useSharedValue(0)
  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [
      {
        translateY: (1 - contentOpacity.value) * 10
      }
    ]
  }))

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

  const handleShowTiktokModal = () => {
    setTiktokModalVisible(true)
    modalOpacity.value = withTiming(1, {
      duration: 300,
      easing: T.easings.speedy
    })
    contentOpacity.value = withTiming(1, {
      duration: 300,
      easing: T.easings.speedy
    })
  }

  const handleCloseTiktokModal = () => {
    modalOpacity.value = withTiming(0, {
      duration: 400,
      easing: T.easings.speedy
    })
    contentOpacity.value = withTiming(
      0,
      {
        duration: 400,
        easing: T.easings.speedy
      },
      () => {
        scheduleOnRN(setTiktokModalVisible, false)
        scheduleOnRN(setIsFocused, false)
        scheduleOnRN(setTiktokUrl, '')
        scheduleOnRN(setStep, 'form')
        scheduleOnRN(setError, null)
      }
    )
  }

  const handlePaste = async () => {
    const text = await Clipboard.getStringAsync()
    setTiktokUrl(text)
  }

  const GEMINI_ERRORS: Record<string, string> = {
    GEMINI_UNAVAILABLE: 'Service IA surchargé, réessaie dans quelques secondes',
    GEMINI_TIMEOUT: "L'IA met trop de temps à répondre, réessaie",
    GEMINI_QUOTA: 'Quota IA dépassé, réessaie plus tard'
  }

  const handleTiktokSubmit = async () => {
    setError(null)
    setIsFocused(false)

    const url = tiktokUrl.trim()
    if (!url.includes('tiktok.com') || url.length < 25) return

    try {
      setStep('loading_oembed')

      const oembed = await fetchTikTokOEmbed(url)
      if (oembed?.title) setTitle(oembed.title.slice(0, 80))
      if (oembed?.thumbnail) setImage(oembed.thumbnail)

      try {
        setStep('loading_gemini')

        const extracted = await extractRecipeWithGemini(
          oembed?.caption || '',
          oembed?.title || ''
        )

        if (extracted) {
          console.log(extracted)
          if (extracted.title) setTitle(extracted.title)
          if (extracted.description) setDescription(extracted.description)
          if (extracted.colorId) {
            const accent = ACCENTS.find((a) => a.id === extracted.colorId)
            if (accent) setAccent(accent)
          }
          if (extracted.tags?.length) setActiveTags(extracted.tags)
          if (extracted.ingredients?.length) {
            setIngredients(
              extracted.ingredients.map((i) => ({
                name: i.name,
                quantity: i.quantity || '',
                normalized: i.normalized || i.name.toLowerCase(),
                category: i.category || ''
              }))
            )
          }
          if (extracted.instructions?.length) {
            setInstructions(extracted.instructions)
          }
          handleCloseTiktokModal()
        } else {
          setError('Aucune recette trouvée dans la vidéo TikTok')
          setStep('form')
        }
      } catch (e: any) {
        if (oembed?.caption) setDescription(oembed.caption.slice(0, 500))
        setError(GEMINI_ERRORS[e.message] ?? e.message)
        setStep('form')
      }
    } catch (e: any) {
      if (e.message === 'PHOTO_NOT_SUPPORTED') {
        setError('Les posts photo/carrousel ne sont pas supportés')
      } else {
        setError(e.message)
      }
      setStep('form')
    }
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

  const handleSubmit = async () => {
    if (!title.trim()) {
      setErrorTitleText('Le titre ne peut pas être vide')
      return
    }

    setErrorTitleText(undefined)
    setIsSaving(true)

    const completedIngredients = ingredients
      .filter((i) => i.name.trim())
      .map(addParamsToIngredient)

    let compressedImage: string | null = null
    if (image) {
      const info = await ImageManipulator.manipulate(image).renderAsync()
      const { width, height } = info

      const size = Math.min(width, height)
      const originX = Math.floor((width - size) / 2)
      const originY = Math.floor((height - size) / 2)

      const context = ImageManipulator.manipulate(image)
      context.crop({ originX, originY, width: size, height: size })
      const resize = Math.min(600, size)
      context.resize({ width: resize, height: resize })

      const rendered = await context.renderAsync()
      const saved = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.8,
        base64: true
      })
      compressedImage = `data:image/jpeg;base64,${saved.base64}`
    }

    const placeholderBase64 = `data:image/jpeg;base64,${recipePlaceholderBase64}`

    setImage(compressedImage ?? placeholderBase64)

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        thumbnail: compressedImage ?? placeholderBase64,
        tiktokUrl: tiktokUrl.trim() || null,
        tags: sortedActiveTags,
        ingredients: completedIngredients,
        instructions: instructions.trim(),
        colorId: accent.id
      })
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      onClose()
    }
  }

  const reset = () => {
    setStep('form')
    setAccent(
      ACCENTS.filter((a) => a.color !== accent.color)[
      Math.floor(Math.random() * (ACCENTS.length - 1))
      ]
    )
    setImage(null)
    setTitle('')
    setErrorTitleText(undefined)
    setDescription('')
    setActiveTags([])
    setSearch('')
    setShowFilters(false)
    setShowTagSuggestions(false)
    setIngredients([{ name: '', quantity: '', normalized: '', category: '' }])
    setInstructions('')
    setIsSaving(false)
    handleCloseTiktokModal()
  }

  return (
    <>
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
        onDidDismiss={reset}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
        >
          <FlexContainer dir='column' fill gap='md'>
            <FlexContainer dir='row' center gap='xs'>
              <ThemeText typo='h3' color='greenPrimary' style={{ flex: 1 }}>
                Ajouter une recette
              </ThemeText>
              <Button
                uri={require('@/assets/images/tiktok-outline.png')}
                size='2xxl'
                onPress={handleShowTiktokModal}
                square
                shadow='outer'
                variant='tertiary'
                style={{ padding: 12 }}
              />
              <Button
                icon={Save}
                size='2xxl'
                onPress={handleSubmit}
                square
                shadow='outer'
                variant='tertiary'
              />
            </FlexContainer>
            <View style={styles.cover}>
              <TouchableOpacity
                onPress={handlePickImage}
                activeOpacity={0.8}
                disabled={isSaving}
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
                    color={
                      accent.isInverted ? T.colors.white : T.colors.darkChill
                    }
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
                style={[
                  styles.titleContainer,
                  { backgroundColor: accent.color }
                ]}
              >
                <TextInput
                  scrollEnabled={false}
                  editable={!isSaving}
                  style={[
                    styles.coverTitleInput,
                    {
                      color: accent.isInverted
                        ? T.colors.white
                        : T.colors.darkChill
                    }
                  ]}
                  value={title}
                  onChangeText={(text) => {
                    setTitle(text)
                    setErrorTitleText(undefined)
                  }}
                  placeholder='Titre'
                  cursorColor={
                    accent.isInverted ? T.colors.white : T.colors.darkChill
                  }
                  placeholderTextColor={
                    accent.isInverted
                      ? 'rgba(255, 255, 255, 0.8)'
                      : 'rgba(0, 0, 0, 0.6)'
                  }
                />
              </View>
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
                  style={[styles.accent, { backgroundColor: a.color }]}
                />
              ))}
            </ScrollView>
            <ThemeInput
              placeholder='Description'
              value={description}
              onChangeText={setDescription}
              disabled={isSaving}
              lines={4}
              style={{ minHeight: 70, textAlignVertical: 'top' }}
            />
            <FlexContainer fill>
              <FlexContainer dir='row' gap='sm'>
                <View style={{ flex: 1, position: 'relative' }}>
                  <View
                    style={[
                      styles.searchContainer,
                      isSaving && { backgroundColor: T.colors.greySoft }
                    ]}
                  >
                    <TextInput
                      style={styles.searchInput}
                      value={search}
                      onChangeText={setSearch}
                      placeholder='Tag'
                      placeholderTextColor={'#668D77'}
                      editable={!isSaving}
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
                    fallback={
                      <ActivityIndicator color={T.colors.greenPrimary} />
                    }
                  >
                    <Filters
                      filters={filters}
                      activeTags={sortedActiveTags}
                      toggleTag={toggleTag}
                      removeTag={removeTag}
                      collapsed={!showFilters}
                      disabled={isSaving}
                    />
                  </Suspense>
                )}
              </Expandable>
            </FlexContainer>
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
                      style={{ flex: 1 }}
                      disabled={isSaving}
                    />
                  </View>
                ))}
                <View style={styles.ingredientChild}>
                  <Cta
                    label='Ajouter'
                    onPress={() => {
                      setIngredients((prev) => [
                        ...prev,
                        { name: '', quantity: '', normalized: '', category: '' }
                      ])
                    }}
                    variant='secondary'
                    style={{ flex: 1, paddingVertical: 0 }}
                    disabled={isSaving}
                  />
                </View>
              </View>
            </FlexContainer>
            <FlexContainer gap='xs'>
              <ThemeText typo='p'>Instructions</ThemeText>
              <ThemeInput
                value={instructions}
                onChangeText={setInstructions}
                placeholder='1. Se laver les mains !'
                lines={999}
                disabled={isSaving}
                style={{ minHeight: 200, textAlignVertical: 'top' }}
              />
            </FlexContainer>
          </FlexContainer>
        </ScrollView>
        {isTiktokModalVisible && (
          <Animated.View
            style={[styles.tiktokModal, modalStyle]}
            pointerEvents={isTiktokModalVisible ? 'auto' : 'none'}
            accessible={false}
          >
            <TouchableOpacity
              style={{ ...StyleSheet.absoluteFillObject }}
              onPress={handleCloseTiktokModal}
              activeOpacity={1}
            >
              <Animated.View style={styles.backdrop} />
            </TouchableOpacity>
            <Animated.View style={[styles.modalContent, contentStyle]}>
              <FlexContainer gap='sm'>
                <FlexContainer dir='row' gap='xs' center>
                  <View
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      width: 34,
                      height: 34,
                      backgroundColor: T.colors.greenSecondary,
                      borderRadius: 4
                    }}
                  >
                    <Image
                      source={require('@/assets/images/tiktok.png')}
                      style={{ width: 18, height: 18 }}
                      contentFit='contain'
                    />
                  </View>
                  <ThemeText typo='h3' color='greenPrimary'>
                    Ajouter via TikTok
                  </ThemeText>
                </FlexContainer>
                <ThemeText typo='pp' align='center'>
                  Copier/coller le lien d&apos;une vidéo TikTok pour générer la
                  recette
                </ThemeText>
              </FlexContainer>
              <FlexContainer dir='column' center gap='xs'>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.textInput}
                    placeholder='url'
                    value={tiktokUrl}
                    onChangeText={setTiktokUrl}
                    editable={!isLoading}
                    numberOfLines={1}
                    scrollEnabled={false}
                    onBlur={() => setIsFocused(false)}
                    onFocus={() => {
                      setIsFocused(true)
                    }}
                    selection={
                      isFocused
                        ? { start: tiktokUrl.length, end: tiktokUrl.length }
                        : { start: 0, end: 0 }
                    }
                  />
                  <TouchableOpacity
                    style={styles.paste}
                    activeOpacity={0.7}
                    onPress={handlePaste}
                  >
                    <Text style={styles.pasteText}>coller</Text>
                  </TouchableOpacity>
                </View>
                {!isLoading && error && (
                  <Text
                    style={{ color: T.colors.red, alignSelf: 'flex-start' }}
                  >
                    {error}
                  </Text>
                )}
              </FlexContainer>
              {isLoading && (
                <Text style={{ color: T.colors.greenPrimary, opacity: 0.8 }}>
                  {step === 'loading_oembed'
                    ? 'Récupération des informations TikTok...'
                    : 'Extraction de la recette...'}
                </Text>
              )}
              <Cta
                label='Valider'
                onPress={handleTiktokSubmit}
                disabled={!tiktokUrl.trim() || isLoading}
                loading={isLoading}
                style={{ paddingHorizontal: 50, paddingVertical: 12 }}
              />
            </Animated.View>
          </Animated.View>
        )}
      </TrueSheet>
    </>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    backgroundColor: T.colors.whiteChill,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingTop: T.spacings.xl,
    paddingHorizontal: T.spacings.lg,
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
  tiktokModal: {
    ...StyleSheet.absoluteFillObject,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: T.spacings.lg,
    zIndex: 1000
  },
  backdrop: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.5)'
  },
  modalContent: {
    marginTop: -100,
    backgroundColor: T.colors.whiteChill,
    padding: T.spacings.xl,
    borderRadius: 24,
    display: 'flex',
    alignItems: 'center',
    gap: 20
  },
  inputContainer: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.spacings.xs,
    borderWidth: 1,
    borderColor: T.colors.greyGreen,
    borderRadius: 6,
    paddingLeft: 10,
    paddingRight: 10,
    height: 48
  },
  textInput: {
    flex: 1,
    height: '100%',
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    lineHeight: 20,
    color: T.colors.darkChill
  },
  paste: {
    backgroundColor: T.colors.greenSecondary,
    borderRadius: 50,
    height: 28,
    paddingHorizontal: 14,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    boxShadow: T.shadows.xs
  },
  pasteText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 14,
    color: T.colors.darkChill
  }
})
