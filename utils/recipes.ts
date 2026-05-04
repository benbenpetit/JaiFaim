import { CATEGORY_MAP } from '@/constants/recipe'
import { FilterGroup, Ingredient, RecipeFilters } from '@/types'

export const TAG_GROUPS: FilterGroup[] = [
  {
    key: 'temps',
    label: 'Temps de préparation',
    tags: ['<30mins', '<60mins', '<90mins', '<120mins', '>120mins']
  },
  {
    key: 'criteres',
    label: 'Critères diverses',
    tags: [
      'hiver',
      'été',
      'healthy',
      'gourmand',
      'végé',
      'vegan',
      'spicy',
      'facile'
    ]
  }
]

export const buildIngredientGroups = (recipes: any[]): FilterGroup[] => {
  const map = new Map<string, Set<string>>()

  for (const recipe of recipes) {
    for (const ing of recipe.ingredients ?? []) {
      if (!ing.category || !ing.normalized) continue
      if (!map.has(ing.category)) map.set(ing.category, new Set())
      map.get(ing.category)!.add(ing.normalized)
    }
  }

  const ORDER = [
    'tout',
    'féculents',
    'légumineuses',
    'légumes',
    'fruits',
    'fromages',
    'viandes',
    'poissons',
    'sauces',
    'épices',
    'autre'
  ]

  const groups: FilterGroup[] = []

  const allNormalized = new Set<string>()
  map.forEach((set) => set.forEach((v) => allNormalized.add(v)))
  groups.push({ key: 'tout', label: 'tout', tags: Array.from(allNormalized) })

  for (const cat of ORDER.slice(1)) {
    const set = map.get(cat)
    if (set && set.size > 0) {
      groups.push({ key: cat, label: cat, tags: Array.from(set) })
    }
  }

  map.forEach((set, cat) => {
    if (!ORDER.includes(cat)) {
      groups.push({ key: cat, label: cat, tags: Array.from(set) })
    }
  })

  return groups
}

export const buildFiltersFromRecipes = (recipes?: any[]): RecipeFilters => {
  return {
    tagGroups: TAG_GROUPS,
    ingredientGroups: recipes ? buildIngredientGroups(recipes) : []
  }
}

const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')

export const addParamsToIngredient = (input: Ingredient): Ingredient => {
  const raw = normalizeText(input.name)

  const match = Object.keys(CATEGORY_MAP).find((key) => raw.includes(key))

  const normalized = match || raw.split(' ')[0]

  const category = CATEGORY_MAP[normalized] || CATEGORY_MAP.default

  const hasChanged = input.normalized !== normalized

  if (!hasChanged && input.category) {
    return input
  }

  return {
    ...input,
    normalized,
    category
  }
}
