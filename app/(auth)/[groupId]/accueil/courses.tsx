import { useState } from 'react'
import { StyleSheet, SectionList, View } from 'react-native'
import { useGroup } from '@/contexts/GroupContext'
import { Button, FlexContainer, ThemeText } from '@/components'
import type { ShoppingItem } from '@/types'
import { getTodayKey } from '@/utils/date'
import T from '@/constants/theme'
import { Copy, List, Utensils } from 'lucide-react-native'
import * as Clipboard from 'expo-clipboard'

type ViewType = 'full' | 'by_recipe'

const parseQuantity = (
  q: string | null
): { value: number; unit: string } | null => {
  if (!q) return null
  const match = q.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/)
  if (!match) return null
  return {
    value: parseFloat(match[1].replace(',', '.')),
    unit: match[2].trim()
  }
}

const aggregateItems = (items: ShoppingItem[]): ShoppingItem[] => {
  const map = new Map<
    string,
    ShoppingItem & { _total?: number; _unit?: string }
  >()

  for (const item of items) {
    const key = item.ingredientName.toLowerCase().trim()
    const existing = map.get(key)
    const parsed = parseQuantity(item.quantity)

    if (!existing) {
      map.set(key, { ...item })
      continue
    }

    const existingParsed = parseQuantity(existing.quantity)
    if (
      parsed &&
      existingParsed &&
      parsed.unit.toLowerCase() === existingParsed.unit.toLowerCase()
    ) {
      const total = existingParsed.value + parsed.value
      const unit = parsed.unit
      existing.quantity = unit ? `${total}${unit}` : `${total}`
      existing.recipeName = ''
    } else {
      if (item.quantity && existing.quantity) {
        existing.quantity = `${existing.quantity} + ${item.quantity}`
      }
      existing.recipeName = ''
    }
  }

  return Array.from(map.values())
}

const buildCopyText = (
  view: ViewType,
  items: ShoppingItem[],
  byRecipe: Record<string, ShoppingItem[]>
): string => {
  if (view === 'full') {
    const agg = aggregateItems(items)
    return agg
      .map((i) => `• ${i.quantity ? `${i.quantity} ` : ''}${i.ingredientName}`)
      .join('\n')
  } else {
    return Object.entries(byRecipe)
      .map(
        ([recipeName, recipeItems]) =>
          `${recipeName} :\n` +
          recipeItems
            .map(
              (i) =>
                `  • ${i.quantity ? `${i.quantity} ` : ''}${i.ingredientName}`
            )
            .join('\n')
      )
      .join('\n\n')
  }
}

const CoursesScreen = () => {
  const { slots, recipes } = useGroup()
  const [view, setView] = useState<ViewType>('by_recipe')
  const [copied, setCopied] = useState(false)

  const today = getTodayKey()
  const items: ShoppingItem[] = []

  slots
    .filter((s) => s.date >= today && s.confirmedRecipeId)
    .forEach((slot) => {
      const recipe = recipes.find((r) => r.id === slot.confirmedRecipeId)
      if (!recipe) return
      recipe.ingredients.forEach((ing) => {
        items.push({
          ingredientName: ing.name,
          quantity: ing.quantity,
          recipeName: recipe.title,
          recipeId: recipe.id
        })
      })
    })

  const byRecipe: Record<string, ShoppingItem[]> = {}
  items.forEach((item) => {
    if (!byRecipe[item.recipeName]) byRecipe[item.recipeName] = []
    byRecipe[item.recipeName].push(item)
  })

  const sections = Object.entries(byRecipe).map(([title, data]) => ({
    title,
    data
  }))

  const aggregatedItems = aggregateItems(items)

  const handleCopy = async () => {
    const text = buildCopyText(view, items, byRecipe)
    await Clipboard.setStringAsync(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <View style={{ flex: 1 }}>
      <SectionList
        style={styles.scrollView}
        scrollEnabled
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        sections={
          view === 'by_recipe'
            ? sections
            : [{ title: '', data: aggregatedItems }]
        }
        ListHeaderComponent={
          <FlexContainer
            dir='row'
            gap='sm'
            center
            style={{ marginBottom: view === 'by_recipe' ? 0 : T.spacings.md }}
          >
            <ThemeText typo='h3' color='greenPrimary' style={{ flex: 1 }}>
              Ingrédients
            </ThemeText>
            <View style={styles.switch}>
              <Button
                icon={Utensils}
                onPress={() => setView('by_recipe')}
                variant={view === 'by_recipe' ? 'secondary' : 'tertiary'}
                size='2xl'
                square
                shadow={view === 'by_recipe' ? 'inner' : 'outer'}
                style={{
                  borderTopRightRadius: 0,
                  borderBottomRightRadius: 0
                }}
              />
              <Button
                icon={List}
                onPress={() => setView('full')}
                variant={view === 'full' ? 'secondary' : 'tertiary'}
                size='2xl'
                square
                shadow={view === 'full' ? 'inner' : 'outer'}
                style={{
                  borderTopLeftRadius: 0,
                  borderBottomLeftRadius: 0
                }}
              />
            </View>
            <Button
              icon={Copy}
              onPress={handleCopy}
              variant={copied ? 'secondary' : 'tertiary'}
              size='2xl'
              shadow={copied ? 'inner' : 'outer'}
              square
            />
          </FlexContainer>
        }
        keyExtractor={(item, i) =>
          `${item.recipeId}_${item.ingredientName}_${i}`
        }
        renderSectionHeader={({ section: { title } }) =>
          title ? (
            <ThemeText
              typo='p'
              style={{
                textDecorationLine: 'underline',
                marginTop: T.spacings.md,
                marginBottom: T.spacings.xxs
              }}
            >
              {title} :
            </ThemeText>
          ) : null
        }
        renderItem={({ item }) => {
          const key = `${item.recipeId}_${item.ingredientName}`
          return (
            <ThemeText key={key} typo='p'>
              {'\u2022 '}
              {item.quantity && `${item.quantity} `}
              {item.ingredientName}
            </ThemeText>
          )
        }}
      />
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
    padding: T.spacings.lg,
    paddingTop: T.spacings.xl,
    paddingBottom: T.spacings['3xl']
  },
  switch: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center'
  }
})

export default CoursesScreen
