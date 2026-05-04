import T from '@/constants/theme'
import { Ingredient } from '@/types'
import { parseIngredientText, formatIngredientText } from '@/utils/ingredients'
import { X } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  type ViewProps
} from 'react-native'

interface IngredientProps extends ViewProps {
  ingredient: Ingredient
  onChange?: (ingredient: Ingredient) => void
  onRemove?: () => void
  disabled?: boolean
}

export const IngredientBox = ({
  ingredient,
  onChange,
  onRemove,
  disabled,
  style
}: IngredientProps) => {
  const [localValue, setLocalValue] = useState(
    formatIngredientText(ingredient.quantity, ingredient.name)
  )

  useEffect(() => {
    setLocalValue(formatIngredientText(ingredient.quantity, ingredient.name))
  }, [ingredient.quantity, ingredient.name])

  const handleChange = (text: string) => {
    setLocalValue(text)
    const { quantity, name } = parseIngredientText(text)
    onChange?.({ ...ingredient, name, quantity })
  }

  return (
    <View style={[styles.base, disabled && styles.disabled, style]}>
      <TextInput
        value={localValue}
        onChangeText={handleChange}
        placeholder='ex: 200g tomates'
        placeholderTextColor='#668D77'
        editable={!disabled}
        style={styles.input}
      />
      {!disabled && (
        <TouchableOpacity
          style={styles.cross}
          activeOpacity={0.8}
          onPress={onRemove}
        >
          <X size='100%' color={T.colors.greyGreen} />
        </TouchableOpacity>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    position: 'relative',
    flex: 1,
    display: 'flex',
    width: '100%',
    borderRadius: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: T.colors.greyGreen
  },
  input: {
    height: '100%',
    color: T.colors.greenPrimary,
    ...T.typos.pp
  },
  cross: {
    position: 'absolute',
    zIndex: 1,
    top: -4,
    right: -4,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: T.colors.greyGreen,
    backgroundColor: T.colors.whiteChill,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    padding: 4
  },
  disabled: {
    backgroundColor: T.colors.greySoft
  }
})
