import React, {
  useState,
  useEffect,
  useRef,
  Fragment,
  useCallback
} from 'react'
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Pressable,
  Keyboard,
  ActivityIndicator
} from 'react-native'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useAuth } from '@/contexts/AuthContext'
import T from '@/constants/theme'
import {
  Button,
  Cta,
  FlexContainer,
  GroupPreview,
  ThemeInput,
  ThemeText
} from '@/components'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence
} from 'react-native-reanimated'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Group } from '@/types'
import { ChevronLeft, Pencil } from 'lucide-react-native'
import { pickImage } from '@/utils/pick-image'
import { SaveFormat, ImageManipulator } from 'expo-image-manipulator'
import { groupPlaceholderBase64 } from '@/constants/base64-placeholder'
import { SafeAreaView } from 'react-native-safe-area-context'

const Digit = ({
  digit,
  isActive,
  isKeyboardVisible
}: {
  digit?: string
  isActive: boolean
  isKeyboardVisible: boolean
}) => {
  const opacity = useSharedValue(0)

  useEffect(() => {
    if (digit) {
      opacity.value = withTiming(1, {
        duration: 100
      })
    } else {
      opacity.value = withTiming(0, {
        duration: 100
      })
    }
  }, [digit, opacity])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value
  }))

  const cursorOpacity = useSharedValue(1)

  useEffect(() => {
    if (isActive) {
      cursorOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 0 }),
          withTiming(1, { duration: 450 }),
          withTiming(0, { duration: 0 }),
          withTiming(0, { duration: 450 })
        ),
        -1,
        false
      )
    } else {
      cursorOpacity.value = 1
    }
  }, [isActive, cursorOpacity])

  const cursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value
  }))

  return (
    <FlexContainer style={{ rowGap: 2, maxWidth: 38 }}>
      <Animated.Text
        style={[
          {
            flex: 1,
            width: 38,
            ...T.typos.h1,
            color: T.colors.greenPrimary,
            textAlign: 'center'
          },
          animatedStyle
        ]}
      >
        {digit || ' '}
      </Animated.Text>
      <View style={{ position: 'relative' }}>
        <View
          style={{
            width: 38,
            height: 3,
            borderRadius: 4,
            backgroundColor: T.colors.greyGreen
          }}
        />
        {isActive && isKeyboardVisible && (
          <Animated.View
            style={[
              {
                position: 'absolute',
                width: 2,
                height: 32,
                backgroundColor: T.colors.darkChill,
                top: -36,
                left: '50%',
                transform: [{ translateX: -1 }]
              },
              cursorStyle
            ]}
          />
        )}
      </View>
    </FlexContainer>
  )
}

type Screen = 'home' | 'create' | 'created' | 'join' | 'join-validation'

const OnboardingScreen = () => {
  const {
    user,
    appUser,
    signInAnon,
    getGroup,
    createGroup,
    joinGroup,
    updateUser
  } = useAuth()
  const [screen, setScreen] = useState<Screen>('home')
  const [loading, setLoading] = useState(false)

  const handlePreviousScreen = () => {
    if (screen === 'create' || screen === 'join') {
      setScreen('home')
    } else if (screen === 'created') {
      setScreen('create')
    } else if (screen === 'join-validation') {
      setScreen('join')
      setInvitedGroup(null)
      setCode('')
    } else if (
      screen === 'home' &&
      appUser?.groupIds &&
      appUser.groupIds.length > 0
    ) {
      router.back()
    }
  }

  const [groupImage, setGroupImage] = useState<string | null>(null)
  const [groupImageSize, setGroupImageSize] = useState<{
    width: number
    height: number
  } | null>(null)
  const [groupName, setGroupName] = useState('')
  const [groupNameError, setGroupNameError] = useState<string | undefined>()
  const [groupFirstname, setGroupFirstname] = useState(
    appUser?.displayName && appUser.displayName !== 'Anonyme'
      ? appUser.displayName
      : ''
  )
  const [groupFirstnameError, setGroupFirstnameError] = useState<
    string | undefined
  >()
  const [genCode, setGenCode] = useState('')

  const inputRef = useRef<TextInput>(null)
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)

  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string | undefined>()

  const [invitedGroup, setInvitedGroup] = useState<Group | null>(null)
  const [firstname, setFirstname] = useState(
    appUser?.displayName && appUser.displayName !== 'Anonyme'
      ? appUser.displayName
      : ''
  )
  const [firstnameError, setFirstnameError] = useState<string | undefined>()

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () =>
      setIsKeyboardVisible(true)
    )
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setIsKeyboardVisible(false)
    )
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  const ensureAuth = useCallback(async () => {
    if (!user) await signInAnon()
  }, [user, signInAnon])

  const handlePickGroupImage = async () => {
    const result = await pickImage()
    if (!result?.canceled) {
      if (result) {
        setGroupImage(result.assets[0].uri)
        setGroupImageSize({
          width: result.assets[0].width,
          height: result.assets[0].height
        })
      }
    }
  }

  const handleCreate = async () => {
    if (!groupName.trim()) {
      setGroupNameError('Entre le nom du groupe !')
    }
    if (!groupFirstname?.trim()) {
      setGroupFirstnameError('Entre ton prénom !')
    }

    if (!groupName.trim() || !groupFirstname?.trim()) {
      return
    }

    setLoading(true)

    try {
      await ensureAuth()

      if (groupFirstname.trim() !== appUser?.displayName) {
        await updateUser({ displayName: groupFirstname.trim() })
      }

      let compressedImage: string | null = null
      if (groupImage && groupImageSize) {
        const { width, height } = groupImageSize

        const size = Math.min(width, height)
        const originX = Math.floor((width - size) / 2)
        const originY = Math.floor((height - size) / 2)

        const context = ImageManipulator.manipulate(groupImage)
        context.crop({ originX, originY, width: size, height: size })
        context.resize({ width: 300, height: 300 })

        const rendered = await context.renderAsync()
        const saved = await rendered.saveAsync({
          format: SaveFormat.JPEG,
          compress: 0.8,
          base64: true
        })
        compressedImage = `data:image/jpeg;base64,${saved.base64}`
      }

      setGroupImage(
        compressedImage ?? `data:image/jpeg;base64,${groupPlaceholderBase64}`
      )

      const c = await createGroup(
        groupName.trim(),
        compressedImage
          ? compressedImage
          : `data:image/jpeg;base64,${groupPlaceholderBase64}`,
        groupFirstname.trim(),
        appUser?.photoURL ?? null
      )
      setGenCode(c)
      setScreen('created')
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCodeVerification = useCallback(async () => {
    if (code.trim().length !== 6) {
      setCodeError('Le code doit contenir 6 chiffres')
      return
    }

    try {
      await ensureAuth()
      const group = await getGroup(code.trim())
      if (!group) {
        setCodeError("Le code saisi n'est pas valide")
        return
      }
      setInvitedGroup(group)
      setCodeError(undefined)
      setScreen('join-validation')
    } catch {
      setCodeError('Erreur réseau, réessaie')
    }
  }, [ensureAuth, getGroup, code])

  const handleJoinGroup = async () => {
    if (!firstname.trim()) {
      setFirstnameError('Entre ton prénom !')
      return
    }

    setLoading(true)

    if (firstname.trim() !== appUser?.displayName) {
      await updateUser({ displayName: firstname.trim() })
    }

    try {
      await ensureAuth()
      await joinGroup(code.trim(), firstname.trim(), appUser?.photoURL ?? null)
      router.replace(`/(auth)/g_${code.trim()}`)
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    } finally {
      setLoading(false)
    }
  }

  const goToGroup = () => {
    if (appUser?.groupIds.includes(`g_${genCode}`)) {
      router.replace(`/(auth)/g_${genCode}`)
    }
  }

  useEffect(() => {
    if (code.trim().length === 6) {
      Keyboard.dismiss()
      handleCodeVerification()
    }
  }, [code, handleCodeVerification])

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <KeyboardAwareScrollView
        contentContainerStyle={{
          flex: 1
        }}
        enableOnAndroid
        extraScrollHeight={30}
        keyboardShouldPersistTaps='handled'
      >
        {(screen !== 'home' ||
          (appUser?.groupIds && appUser.groupIds.length > 0)) &&
          screen !== 'created' && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => handlePreviousScreen()}
              activeOpacity={0.8}
            >
              <ChevronLeft size={'100%'} color='#FFFFFF' />
            </TouchableOpacity>
          )}
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps='handled'
        >
          {screen === 'home' && (
            <FlexContainer fill rowGap='2xl'>
              <FlexContainer fill rowGap='md' center>
                <FlexContainer
                  rowGap='xl'
                  style={{ paddingHorizontal: T.spacings.md }}
                  center
                >
                  <Image
                    source={require('@/assets/images/logo.avif')}
                    priority='high'
                    style={{ height: 64, aspectRatio: 1 }}
                    contentFit='contain'
                  />
                  <FlexContainer rowGap='md'>
                    <ThemeText color='greenPrimary' typo='h1' align='center'>
                      Qu’est-ce qu’on mange ce soir ?
                    </ThemeText>
                    <ThemeText color='greenPrimary' typo='p' align='center'>
                      Organise les repas avec ta famille, ton/ta partenaire ou
                      tes colocs...
                    </ThemeText>
                  </FlexContainer>
                </FlexContainer>
                <View style={styles.coverWrapper}>
                  <Image
                    source={require('@/assets/images/kitchen.avif')}
                    priority='high'
                    style={{
                      ...styles.cover,
                      width: 500,
                      maxWidth: '100%'
                    }}
                    contentFit='contain'
                  />
                </View>
              </FlexContainer>
              <FlexContainer gap='xs'>
                <Cta
                  label='Créer un groupe'
                  onPress={() => setScreen('create')}
                  variant='primary'
                />
                <Cta
                  label='Rejoindre avec un code'
                  onPress={() => setScreen('join')}
                  variant='ghost'
                />
              </FlexContainer>
            </FlexContainer>
          )}

          {screen === 'create' && (
            <FlexContainer fill rowGap='3xl' center>
              <FlexContainer
                rowGap='md'
                style={{ paddingHorizontal: T.spacings.md }}
                center
              >
                <ThemeText color='greenPrimary' typo='h2' align='center'>
                  Créer un groupe
                </ThemeText>
                <ThemeText color='greenPrimary' typo='p' align='center'>
                  Donne un nom à ton groupe et choisis une photo pour le
                  représenter
                </ThemeText>
              </FlexContainer>
              <FlexContainer center rowGap='lg'>
                <FlexContainer style={styles.createImgWrapper}>
                  <View style={styles.createImgButtonWrapper}>
                    <Button
                      icon={Pencil}
                      variant='secondary'
                      onPress={handlePickGroupImage}
                      style={styles.createImgButton}
                      activeOpacity={1}
                      loading={loading}
                    />
                  </View>
                  <View style={styles.createImgVeil} />
                  <Image
                    source={
                      groupImage
                        ? { uri: groupImage }
                        : require('@/assets/images/group-placeholder.jpg')
                    }
                    style={styles.createImg}
                    contentFit='cover'
                  />
                </FlexContainer>
                <ThemeInput
                  placeholder='Nom du groupe'
                  value={groupName}
                  onChangeText={setGroupName}
                  errorText={groupNameError}
                  showError={!!groupNameError}
                  disabled={loading}
                  style={{ minHeight: 52 }}
                />
                <ThemeInput
                  placeholder='Prénom'
                  value={groupFirstname}
                  onChangeText={setGroupFirstname}
                  errorText={groupFirstnameError}
                  showError={!!groupFirstnameError}
                  disabled={
                    loading ||
                    (!!appUser?.displayName &&
                      appUser.displayName !== 'Anonyme')
                  }
                  style={{ minHeight: 52 }}
                />
                <Cta
                  label='Créer'
                  variant='primary'
                  onPress={handleCreate}
                  loading={loading}
                />
              </FlexContainer>
            </FlexContainer>
          )}

          {screen === 'created' && (
            <FlexContainer fill rowGap='xl' center>
              <ThemeText color='greenPrimary' typo='h2' align='center'>
                Groupe créé ! 🎉
              </ThemeText>
              <GroupPreview
                photoURL={groupImage || undefined}
                name={groupName}
                membersCount={1}
                code={genCode}
              />
              <Cta
                label='Aller au groupe'
                variant='primary'
                onPress={goToGroup}
                loading={loading}
              />
            </FlexContainer>
          )}

          {screen === 'join' && (
            <FlexContainer fill rowGap='3xl' center>
              <FlexContainer
                rowGap='md'
                style={{ paddingHorizontal: T.spacings.md }}
              >
                <ThemeText color='greenPrimary' typo='h2' align='center'>
                  Saisir le code
                </ThemeText>
                <ThemeText color='greenPrimary' typo='p' align='center'>
                  Demande à un membre du groupe de t’envoyer le code
                </ThemeText>
              </FlexContainer>
              <FlexContainer center style={{ position: 'relative' }}>
                <TextInput
                  ref={inputRef}
                  value={code}
                  onChangeText={(v) =>
                    setCode(v.replace(/\D/g, '').slice(0, 6))
                  }
                  keyboardType='number-pad'
                  maxLength={6}
                  style={{
                    position: 'absolute',
                    opacity: 0,
                    height: 1,
                    width: 1
                  }}
                />
                <Pressable
                  onPress={() => {
                    if (isKeyboardVisible) {
                      inputRef.current?.focus()
                    } else {
                      Keyboard.dismiss()
                      setTimeout(() => inputRef.current?.focus(), 50)
                    }
                  }}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <Fragment key={i}>
                      <Digit
                        digit={code[i]}
                        isActive={code.length === i}
                        isKeyboardVisible={isKeyboardVisible}
                      />
                      {i === 2 && <View style={{ width: 12 }} />}
                    </Fragment>
                  ))}
                </Pressable>
                {loading && (
                  <ActivityIndicator
                    size='large'
                    color={T.colors.greenPrimary}
                  />
                )}
                {!!codeError && (
                  <ThemeText
                    color='red'
                    typo='pp'
                    style={{ position: 'absolute', bottom: -40 }}
                  >
                    {codeError}
                  </ThemeText>
                )}
              </FlexContainer>
            </FlexContainer>
          )}

          {screen === 'join-validation' && invitedGroup && (
            <FlexContainer fill rowGap='xl' center>
              <ThemeText color='greenPrimary' typo='h2' align='center'>
                Bonne pioche !
              </ThemeText>
              <GroupPreview
                photoURL={invitedGroup.photoURL || undefined}
                name={invitedGroup.name}
                membersCount={invitedGroup.membersCount}
              />
              <FlexContainer gap='lg'>
                <ThemeInput
                  placeholder='Prénom'
                  value={firstname}
                  onChangeText={setFirstname}
                  errorText={firstnameError}
                  showError={!!firstnameError}
                  disabled={
                    loading ||
                    (!!appUser?.displayName &&
                      appUser.displayName !== 'Anonyme')
                  }
                  style={{ minHeight: 52 }}
                />
                <Cta
                  label='Rejoindre'
                  variant='primary'
                  onPress={handleJoinGroup}
                  loading={loading}
                />
              </FlexContainer>
            </FlexContainer>
          )}
        </ScrollView>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: T.spacings['xl'],
    paddingBottom: T.spacings.sm,
    paddingHorizontal: T.spacings.lg
  },
  createImgWrapper: {
    maxWidth: 136
  },
  createImg: {
    flex: 1,
    aspectRatio: 1,
    width: '100%',
    height: '100%',
    borderRadius: 999
  },
  createImgButtonWrapper: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2
  },
  createImgButton: {},
  createImgVeil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 1,
    borderRadius: 999
  },
  backButton: {
    position: 'absolute',
    top: T.spacings.lg,
    left: T.spacings.lg,
    zIndex: 10,
    width: 40,
    height: 40,
    padding: 8,
    paddingLeft: 6,
    backgroundColor: T.colors.greenPrimary,
    borderRadius: 999,
    boxShadow: T.shadows.sm
  },
  appLogo: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold'
  },
  coverWrapper: {
    flex: 1,
    display: 'flex',
    padding: T.spacings.lg,
    justifyContent: 'center',
    alignItems: 'center'
  },
  cover: {
    flex: 1
  },
  codeInput: {
    ...T.typos.h1,
    color: T.colors.greenPrimary,
    letterSpacing: 12,
    textAlign: 'center',
    borderColor: T.colors.greyGreen
  }
})

export default OnboardingScreen
