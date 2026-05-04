import { FlexContainer } from '@/components/FlexContainer'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Cta } from '@/components/ui/Cta'
import { recipePlaceholderBase64 } from '@/constants/base64-placeholder'
import { ACCENTS } from '@/constants/recipe'
import T from '@/constants/theme'
import { useAuth } from '@/contexts/AuthContext'
import { GroupMember, Recipe, Slot } from '@/types'
import { getTodayKey } from '@/utils/date'
import { getFormattedBase64 } from '@/utils/image'
import { Image } from 'expo-image'
import { Pencil, Trash2 } from 'lucide-react-native'
import {
  StyleSheet,
  View,
  Text,
  type ViewProps,
  TouchableOpacity
} from 'react-native'

interface SlotCardProps extends ViewProps {
  slot: Slot
  proposedRecipes: Recipe[]
  confirmedRecipe?: Recipe
  creator?: GroupMember
  onDelete: () => void
  onOpenEdit: () => void
  onPressVote: () => void
  onPressRecipe: () => void
}

export const SlotCard = ({
  slot,
  proposedRecipes,
  confirmedRecipe,
  creator,
  onDelete,
  onOpenEdit,
  onPressVote,
  onPressRecipe,
  style,
  ...rest
}: SlotCardProps) => {
  const { user } = useAuth()
  const isMySlot = slot.createdBy === user?.uid
  // const isCook = slot.cookId === user?.uid
  const isPast = slot.date < getTodayKey()

  const accents = confirmedRecipe
    ? [
        ACCENTS.find((a) => a.id === confirmedRecipe.colorId) || {
          id: 'placeholder',
          color: T.colors.greySoft
        }
      ]
    : proposedRecipes.length > 0
      ? proposedRecipes.map(
          (r) =>
            ACCENTS.find((a) => a.id === r.colorId) || {
              id: 'placeholder',
              color: T.colors.greySoft,
              isInverted: true
            }
        )
      : [{ id: 'placeholder', color: T.colors.greySoft }]

  const displayedImages = confirmedRecipe
    ? [confirmedRecipe.thumbnail]
    : proposedRecipes.map((r) => r.thumbnail)

  return (
    <TouchableOpacity
      onPress={onPressRecipe}
      disabled={!confirmedRecipe}
      style={{ flex: 1 }}
      activeOpacity={0.9}
    >
      <FlexContainer fill gap='xxs' style={[styles.container, style]} {...rest}>
        <FlexContainer dir='row' gap='xs' spaceBetween style={styles.actions}>
          <Avatar
            size={T.spacings['2xxl']}
            name={creator?.displayName}
            photoURL={creator?.photoURL}
            withBorder
            style={{ boxShadow: T.shadows.xs }}
          />
          {isMySlot && !isPast && (
            <FlexContainer dir='row' gap='xs' style={{ width: 'auto' }}>
              <Button
                icon={Trash2}
                size='2xxl'
                variant='inverted'
                onPress={onDelete}
                shadow='outer'
              />
              <Button
                icon={Pencil}
                size='2xxl'
                variant='inverted'
                onPress={onOpenEdit}
                shadow='outer'
              />
            </FlexContainer>
          )}
        </FlexContainer>
        {!confirmedRecipe && (
          <View style={styles.vote}>
            {!isMySlot && (
              <Cta
                label='Voter'
                onPress={onPressVote}
                variant='primary'
                style={{ width: 'auto', paddingVertical: 12 }}
                withShadow
              />
            )}
          </View>
        )}
        <View
          style={[
            styles.imagesWrapper,
            !confirmedRecipe && { borderRadius: 24 }
          ]}
        >
          <View style={styles.backgroundRow}>
            <View
              style={{
                width: 10,
                backgroundColor: accents[0].color
              }}
            />
            {accents.map((accent, index) => (
              <View
                key={index}
                style={{
                  flex: 1,
                  backgroundColor: accent.color
                }}
              />
            ))}
            <View
              style={{
                width: 10,
                backgroundColor: accents[accents.length - 1].color
              }}
            />
          </View>
          <View
            style={[
              styles.imagesContainer,
              confirmedRecipe && {
                borderBottomLeftRadius: 0,
                borderBottomRightRadius: 0
              }
            ]}
          >
            {displayedImages.length > 0 ? (
              displayedImages.map((uri, index) => (
                <Image
                  key={index}
                  source={{
                    uri: uri
                  }}
                  style={styles.image}
                  contentFit='cover'
                />
              ))
            ) : (
              <Image
                source={{
                  uri: getFormattedBase64(recipePlaceholderBase64)
                }}
                style={styles.image}
                contentFit='cover'
              />
            )}
          </View>
        </View>
        {confirmedRecipe && (
          <View
            style={{
              ...styles.titleContainer,
              backgroundColor: accents[0].color
            }}
          >
            <Text
              style={{
                ...styles.title,
                color: accents[0]?.isInverted
                  ? T.colors.white
                  : T.colors.darkChill
              }}
              numberOfLines={1}
            >
              {confirmedRecipe.title}
            </Text>
          </View>
        )}
      </FlexContainer>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {},
  actions: {
    width: 'auto',
    position: 'absolute',
    left: 18,
    top: 18,
    right: 18,
    zIndex: 2
  },
  vote: {
    position: 'absolute',
    left: 10,
    top: 10,
    right: 10,
    bottom: 0,
    borderRadius: 14,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 64, 31, 0.2)',
    zIndex: 1
  },
  imagesWrapper: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 10,
    overflow: 'hidden'
  },
  backgroundRow: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row'
  },
  imagesContainer: {
    flex: 1,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: 14
  },
  image: {
    flex: 1
  },
  titleContainer: {
    height: 48,
    borderRadius: 24,
    marginTop: -24,
    paddingHorizontal: T.spacings.md,
    display: 'flex',
    justifyContent: 'center'
  },
  title: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 20,
    lineHeight: 24,
    verticalAlign: 'middle',
    textAlignVertical: 'center'
  }
})
