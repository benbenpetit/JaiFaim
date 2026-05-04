import { Text, View, StyleSheet, type ViewProps } from 'react-native'
import { Image } from 'expo-image'
import T from '@/constants/theme'
import { ColorLabel } from '@/types'

interface AvatarProps extends ViewProps {
  size?: number
  name?: string
  photoURL?: string | null
  withBorder?: boolean
  color?: ColorLabel
}

export const Avatar = ({
  size = 36,
  name,
  photoURL,
  withBorder,
  color = 'greenPrimary',
  style
}: AvatarProps) => {
  return (
    <View
      style={[
        styles.base,
        withBorder && styles.withBorder,
        { width: size, height: size, backgroundColor: T.colors[color] },
        style
      ]}
    >
      {photoURL ? (
        <Image
          source={{ uri: photoURL }}
          style={styles.base}
          contentFit='cover'
        />
      ) : (
        <Text style={[styles.text, { fontSize: size / 2.5 }]}>
          {name &&
            name
              .split(' ')
              .map((w) => w[0] ?? '')
              .join('')
              .slice(0, 2)
              .toUpperCase()}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center'
  },
  withBorder: {
    borderWidth: 2,
    borderColor: T.colors.white
  },
  text: {
    color: T.colors.white,
    fontFamily: 'Inter_600SemiBold'
  }
})
