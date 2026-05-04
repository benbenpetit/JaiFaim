import { FlexContainer } from '@/components/FlexContainer'
import { StyleSheet, type ViewProps } from 'react-native'
import T from '@/constants/theme'
import { Image } from 'expo-image'
import { Button } from '@/components/ui/Button'
import { Plus } from 'lucide-react-native'

interface SlotEmptyCardProps extends ViewProps {
  onAddSlot: () => void
  isPast: boolean
}

export const SlotEmptyCard = ({
  onAddSlot,
  isPast,
  style,
  ...rest
}: SlotEmptyCardProps) => {
  return (
    <FlexContainer
      center
      fill
      gap='xxs'
      style={[styles.container, style]}
      {...rest}
    >
      <Image
        source={require('@/assets/images/background-lines.svg')}
        style={styles.background}
        contentFit='cover'
      />
      <FlexContainer center gap='xs'>
        {!isPast && (
          <Button
            icon={Plus}
            onPress={onAddSlot}
            variant='secondary'
            shadow='outer'
          />
        )}
      </FlexContainer>
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: T.colors.yellowPrimary,
    padding: 6,
    borderRadius: 20,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
    borderRadius: 20
  },
  image: {
    width: '100%',
    height: 'auto',
    flex: 1,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6
  },
  title: {
    paddingHorizontal: 8,
    paddingVertical: 8
  }
})
