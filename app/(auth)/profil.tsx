import React, { useEffect, useState } from 'react'
import { View, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuth } from '@/contexts/AuthContext'
import {
  Avatar,
  Button,
  Cta,
  FlexContainer,
  ThemeInput,
  ThemeText
} from '@/components'
import { ChevronLeft } from 'lucide-react-native'
import T from '@/constants/theme'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Image } from 'expo-image'
import { pickImage } from '@/utils/pick-image'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'

const ProfilScreen = () => {
  const router = useRouter()
  const { appUser, updateUser, signInWithGoogle } = useAuth()

  const [newName, setNewName] = useState(appUser?.displayName ?? '')
  const [newNameError, setNewNameError] = useState('')
  const [avatar, setAvatar] = useState<string | null | undefined>(
    appUser?.photoURL
  )
  const [avatarSize, setAvatarSize] = useState<{
    width: number
    height: number
  } | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!newName.trim()) {
      setNewNameError('Le prénom ne peut pas être vide')
      return
    }

    setSaving(true)

    try {
      let compressedImage: string | null = null
      if (avatar !== appUser?.photoURL) {
        if (avatar && avatarSize) {
          const { width, height } = avatarSize

          const size = Math.min(width, height)
          const originX = Math.floor((width - size) / 2)
          const originY = Math.floor((height - size) / 2)

          const context = ImageManipulator.manipulate(avatar)
          context.crop({ originX, originY, width: size, height: size })
          context.resize({ width: 600, height: 600 })

          const rendered = await context.renderAsync()
          const saved = await rendered.saveAsync({
            format: SaveFormat.JPEG,
            compress: 0.8,
            base64: true
          })
          compressedImage = `data:image/jpeg;base64,${saved.base64}`
          setAvatar(compressedImage)
        }
      }

      await updateUser({
        displayName: newName.trim(),
        photoURL: compressedImage ?? appUser?.photoURL ?? null
      })
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    }
    setSaving(false)
  }

  const handlePickGroupImage = async () => {
    const result = await pickImage()
    if (!result?.canceled) {
      if (result) {
        setAvatar(result.assets[0].uri)
        setAvatarSize({
          width: result.assets[0].width,
          height: result.assets[0].height
        })
      }
    }
  }

  useEffect(() => {
    setNewName(appUser?.displayName ?? '')
    setAvatar(appUser?.photoURL)
  }, [appUser?.displayName, appUser?.photoURL])

  const isModified =
    (newName.trim() && newName.trim() !== appUser?.displayName) ||
    avatar !== appUser?.photoURL

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{
        paddingHorizontal: T.spacings.lg,
        paddingBottom: T.spacings['4xl'],
        paddingTop: T.spacings['3xl']
      }}
      enableOnAndroid
      extraScrollHeight={30}
      keyboardShouldPersistTaps='handled'
    >
      <FlexContainer gap='xl'>
        <FlexContainer dir='row' gap='sm' center>
          <Button
            icon={ChevronLeft}
            onPress={() => router.back()}
            variant='primary'
            size='2xl'
            shadow='outer'
            style={{ paddingLeft: 8, paddingRight: 9 }}
          />
          <ThemeText typo='h3' color='greenPrimary' style={{ flex: 1 }}>
            Profil
          </ThemeText>
        </FlexContainer>
        <FlexContainer gap='md' center>
          {/* <TouchableOpacity onPress={() => AsyncStorage.clear()}>
            <Text>Clear</Text>
          </TouchableOpacity> */}
          <TouchableOpacity
            onPress={handlePickGroupImage}
            disabled={saving}
            activeOpacity={0.85}
          >
            <Avatar
              name={appUser?.displayName ?? '?'}
              photoURL={avatar || appUser?.photoURL}
              size={120}
            />
          </TouchableOpacity>
          {appUser?.email && <ThemeText typo='p'>{appUser?.email}</ThemeText>}
          <ThemeInput
            placeholder='Pseudo'
            value={newName}
            onChangeText={setNewName}
            errorText={newNameError}
            showError={!!newNameError}
            disabled={saving}
            style={{ minHeight: 52 }}
          />
          <Cta
            label='Enregistrer'
            onPress={handleSave}
            loading={saving}
            variant={isModified ? 'primary' : 'secondary'}
            disabled={!isModified}
          />
          {(appUser?.isAnonymous || appUser?.isAnonymous === undefined) && (
            <>
              <View
                style={{
                  width: '100%',
                  paddingHorizontal: T.spacings.lg,
                  marginVertical: T.spacings.lg
                }}
              >
                <View
                  style={{
                    height: 1,
                    backgroundColor: '#888'
                  }}
                />
              </View>
              <View style={styles.danger}>
                <ThemeText typo='p' style={{ color: '#308c88' }}>
                  Ton compte est anonyme, il sera perdu si tu désinstalles
                  l&apos;app ou changes d&apos;appareil
                </ThemeText>
              </View>
              <TouchableOpacity
                onPress={signInWithGoogle}
                style={styles.googleBtn}
                activeOpacity={0.8}
              >
                <Image
                  source={require('@/assets/images/google-color.svg')}
                  style={{ width: 24, height: 24 }}
                />
                <ThemeText typo='h4' color='darkChill'>
                  Se connecter avec Google
                </ThemeText>
              </TouchableOpacity>
            </>
          )}
        </FlexContainer>
      </FlexContainer>
    </KeyboardAwareScrollView>
  )
}

const styles = StyleSheet.create({
  danger: {
    backgroundColor: '#d1eeee',
    paddingVertical: 14,
    paddingHorizontal: T.spacings.md,
    borderRadius: 8
  },
  googleBtn: {
    backgroundColor: T.colors.white,
    boxShadow: T.shadows.sm,
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.spacings.sm,
    borderRadius: 50,
    paddingVertical: T.spacings.sm,
    paddingHorizontal: T.spacings.lg
  }
})

export default ProfilScreen
