import React, { useEffect, useState } from 'react'
import { TouchableOpacity, Alert, BackHandler } from 'react-native'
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
import { ChevronLeft, Trash2 } from 'lucide-react-native'
import T from '@/constants/theme'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { pickImage } from '@/utils/pick-image'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { useGroup } from '@/contexts/GroupContext'
import { CopyCode } from '@/components/ui/CopyCode'

const ParametresScreen = () => {
  const router = useRouter()
  const { group, members, updateGroup } = useGroup()
  const { appUser, leaveGroup, removeMemberFromGroup } = useAuth()

  const [newName, setNewName] = useState(group?.name ?? '')
  const [newNameError, setNewNameError] = useState('')
  const [avatar, setAvatar] = useState<string | null>(group?.photoURL ?? null)
  const [avatarSize, setAvatarSize] = useState<{
    width: number
    height: number
  } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        router.back()
        return true
      }
    )

    return () => subscription.remove()
  }, [router])

  useEffect(() => {
    if (!group) return
    setNewName(group.name ?? '')
    setAvatar(group.photoURL ?? null)
  }, [group?.id])

  const handleSave = async () => {
    if (!newName.trim()) {
      setNewNameError('Le nom du groupe ne peut pas être vide')
      return
    }

    setSaving(true)

    try {
      let compressedImage: string | null = null
      if (avatar !== group?.photoURL) {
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

      await updateGroup({
        name: newName.trim(),
        photoURL: compressedImage ?? group?.photoURL ?? null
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

  const handleLeaveGroup = () => {
    if (!group) return
    Alert.alert(
      'Quitter le groupe',
      'Êtes-vous sûr de vouloir quitter le groupe ? Vous devrez être réinvité pour y accéder à nouveau.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Quitter',
          style: 'destructive',
          onPress: async () => {
            try {
              const groupsLength = appUser?.groupIds.length
              if (groupsLength && groupsLength === 1) {
                router.dismissTo('/onboarding')
              } else {
                const otherGroupId = appUser?.groupIds.find(
                  (id) => id !== group.id
                )
                if (otherGroupId) {
                  router.replace(`/(auth)/${otherGroupId}`)
                }
              }
              await leaveGroup(group.id)
            } catch (e: any) {
              Alert.alert('Erreur', e.message)
            }
          }
        }
      ]
    )
  }

  const handleRemoveMemberFromGroup = (memberUid: string) => {
    if (!group) return
    Alert.alert(
      'Supprimer du groupe',
      'Êtes-vous sûr de vouloir supprimer ce membre du groupe ? Il devra être réinvité pour y accéder à nouveau.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeMemberFromGroup(group.id, memberUid)
            } catch (e: any) {
              Alert.alert('Erreur', e.message)
            }
          }
        }
      ]
    )
  }

  const isModified =
    (newName.trim() && newName.trim() !== group?.name) ||
    avatar !== group?.photoURL

  const amIAdmin = members.find((m) => m.uid === appUser?.uid)?.role === 'admin'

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
      showsVerticalScrollIndicator={false}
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
            Paramètres
          </ThemeText>
        </FlexContainer>
        <FlexContainer gap='md' center>
          <TouchableOpacity
            onPress={handlePickGroupImage}
            disabled={saving}
            activeOpacity={0.85}
          >
            <Avatar
              name={group?.name ?? '?'}
              photoURL={avatar || group?.photoURL}
              size={120}
            />
          </TouchableOpacity>
          {group?.id && <CopyCode code={group.id.slice(2, group.id.length)} />}
          <ThemeInput
            placeholder='Nom du groupe'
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
        </FlexContainer>
        <FlexContainer gap='md' style={{ marginTop: T.spacings.md }}>
          <ThemeText typo='h3' color='greenPrimary'>
            Membres du groupe
          </ThemeText>
          <FlexContainer gap='md'>
            {members.map((member) => (
              <FlexContainer key={member.uid} dir='row' gap='sm' center>
                <Avatar
                  name={member.displayName}
                  photoURL={member.photoURL}
                  size={44}
                />
                <ThemeText typo='p' color='darkChill' style={{ flex: 1 }}>
                  {member.displayName + (member.role === 'admin' ? ' 👑' : '')}
                </ThemeText>
                {amIAdmin && member.uid !== appUser?.uid && (
                  <Button
                    icon={Trash2}
                    onPress={() => handleRemoveMemberFromGroup(member.uid)}
                    variant='tertiary'
                    size='2xxl'
                  />
                )}
              </FlexContainer>
            ))}
          </FlexContainer>
        </FlexContainer>
        <FlexContainer gap='md' style={{ marginTop: T.spacings.md }}>
          <ThemeText typo='h3' color='greenPrimary'>
            Actions
          </ThemeText>
          <Cta
            label='Quitter le groupe'
            onPress={handleLeaveGroup}
            variant='danger'
          />
        </FlexContainer>
      </FlexContainer>
    </KeyboardAwareScrollView>
  )
}

export default ParametresScreen
