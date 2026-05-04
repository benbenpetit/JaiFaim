import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView
} from 'react-native'
import type { Recipe } from '@/types'
import { Image } from 'expo-image'
import T from '@/constants/theme'
import { ACCENTS } from '@/constants/recipe'
import { Button } from '@/components/ui/Button'
import { BadgeMinus, BadgePlus } from 'lucide-react-native'

interface Props {
  recipe: Recipe
  onPress: () => void
  showSelectButton?: boolean
  onSelectPress?: () => void
  isSelected?: boolean
  showValidateButton?: boolean
  onValidate?: () => void
}

export const RecipeCard = ({
  recipe,
  onPress,
  showSelectButton,
  onSelectPress,
  isSelected,
  showValidateButton,
  onValidate
}: Props) => {
  const { color, isInverted } =
    ACCENTS.find((a) => a.id === recipe.colorId) || ACCENTS[0]

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: color }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {showSelectButton && (
        <Button
          icon={isSelected ? BadgeMinus : BadgePlus}
          onPress={() => onSelectPress?.()}
          variant='inverted'
          shadow='outer'
          size='2xl'
          style={styles.selectButton}
        />
      )}
      <View style={styles.top}>
        <Image
          style={[
            styles.thumbnail,
            showValidateButton && { borderBottomLeftRadius: 6 }
          ]}
          source={{ uri: recipe.thumbnail }}
          contentFit='cover'
        />
        <View style={styles.content}>
          <View style={styles.contentTop}>
            <Text
              style={[
                styles.title,
                { color: isInverted ? '#FFFFFF' : T.colors.darkChill }
              ]}
              numberOfLines={2}
            >
              {recipe.title}
            </Text>
            {recipe.description && (
              <Text
                style={[
                  styles.description,
                  { color: isInverted ? '#FFFFFF' : T.colors.darkChill }
                ]}
                numberOfLines={1}
              >
                {recipe.description}
              </Text>
            )}
          </View>
          <ScrollView
            horizontal
            style={{ marginRight: -22, marginLeft: -12 }}
            contentContainerStyle={{ paddingRight: 16, paddingLeft: 12 }}
            showsHorizontalScrollIndicator={false}
            bounces={false}
            overScrollMode='never'
            decelerationRate='fast'
            disableIntervalMomentum
          >
            <View
              style={styles.contentBottom}
              onStartShouldSetResponder={() => true}
            >
              {recipe.tags?.map((t) => (
                <View key={t} style={styles.tag}>
                  <Text
                    style={[
                      styles.tagText,
                      { color: isInverted ? color : T.colors.darkChill }
                    ]}
                  >
                    {t}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
      {showValidateButton && (
        <TouchableOpacity
          style={styles.validateButton}
          onPress={onValidate}
          activeOpacity={0.85}
        >
          <Text style={styles.validateText}>Valider</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    padding: 6,
    borderRadius: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: 6
  },
  top: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center'
  },
  selectButton: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 1,
    padding: 8
  },
  thumbnail: {
    height: 112,
    width: 112,
    aspectRatio: 1,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6
  },
  content: {
    flexGrow: 1,
    flexShrink: 1,
    display: 'flex',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 16
  },
  contentTop: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 6
  },
  title: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    lineHeight: 18
  },
  description: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 14
  },
  contentBottom: {
    flexGrow: 1,
    flexShrink: 1,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6
  },
  tag: {
    backgroundColor: '#FFFFFF',
    borderRadius: 50,
    paddingVertical: 4,
    paddingHorizontal: 10,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  tagText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    lineHeight: 16
  },
  validateButton: {
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    height: 36,
    backgroundColor: T.colors.white,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  validateText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
    lineHeight: 20,
    color: T.colors.darkChill
  }
})
