import React from 'react'
import { StyleProp, ViewStyle, View, StyleSheet } from 'react-native'
import { FlexContainer } from '@/components/FlexContainer'
import { Image } from 'expo-image'
import { ThemeText } from '@/components/ThemeText'
import { CopyCode } from '@/components/ui/CopyCode'
import T from '@/constants/theme'

interface GroupPreviewProps {
  photoURL?: string
  name: string
  membersCount: number
  code?: string
  style?: StyleProp<ViewStyle>
}

export const GroupPreview = ({
  photoURL,
  name,
  membersCount,
  code,
  style
}: GroupPreviewProps) => {
  return (
    <FlexContainer rowGap='md' center style={style}>
      <View style={styles.imgWrapper}>
        <Image
          source={{ uri: photoURL }}
          style={styles.img}
          contentFit='cover'
        />
      </View>
      <FlexContainer rowGap='xs' center>
        <ThemeText style={styles.name} color='greenPrimary' align='center'>
          {name}
        </ThemeText>
        <ThemeText typo='h4' color='greenPrimary' align='center'>
          {membersCount} membre
          {membersCount > 1 ? 's' : ''}
        </ThemeText>
        {!!code && <CopyCode code={code} />}
      </FlexContainer>
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  imgWrapper: {
    width: '100%',
    maxWidth: 136,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  img: {
    flex: 1,
    aspectRatio: 1,
    width: '100%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: T.colors.greenSecondary
  },
  name: {
    fontSize: 24,
    fontWeight: 400,
    lineHeight: 30,
    fontFamily: 'Inter-Regular'
  }
})
