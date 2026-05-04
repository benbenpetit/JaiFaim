const UNITS = 'kg|g|mg|l|dl|cl|ml|cs|cc|tsp|tbsp|cup|oz|lb'
const QTY_REGEX = new RegExp(
  `^(\\d+(?:[.,]\\d+)?\\s*(?:${UNITS})?(?:\\s*\\/\\s*\\d+)?)\\s+(.+)$`,
  'i'
)

export const parseIngredientText = (
  text: string
): {
  quantity: string
  name: string
} => {
  const trimmed = text.trim()
  if (!trimmed) return { quantity: '', name: '' }

  const match = trimmed.match(QTY_REGEX)
  if (match) {
    return {
      quantity: match[1].trim(),
      name: match[2].trim()
    }
  }

  return { quantity: '', name: trimmed }
}

export const formatIngredientText = (
  quantity: string | null,
  name: string
): string => {
  if (!quantity) return name
  return `${quantity} ${name}`.trim()
}
