import { View, TouchableOpacity, StyleSheet, ScrollView } from 'react-native'
import { Slot, useLocalSearchParams, useRouter } from 'expo-router'
import { useAuth } from '@/contexts/AuthContext'
import { useGroup } from '@/contexts/GroupContext'
import { Avatar, Cta, FlexContainer, Pill, ThemeText } from '@/components'
import T from '@/constants/theme'
import { ChevronDown, Settings } from 'lucide-react-native'
import { Image } from 'expo-image'
import { useRef, useState } from 'react'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import { useGroups } from '@/hooks/use-groups'

const TABS = [
  { key: 'calendrier', label: 'calendrier' },
  { key: 'courses', label: 'courses' },
  { key: 'recettes', label: 'recettes' }
]

interface GroupHeaderProps {
  groupId: string
  onOpenGroupsModal: () => void
}

const GroupHeader = ({ groupId, onOpenGroupsModal }: GroupHeaderProps) => {
  const router = useRouter()
  const { group } = useGroup()
  const { appUser } = useAuth()

  const [activeTab, setActiveTab] = useState('calendrier')

  const navigate = (tab: string) => {
    if (activeTab === tab) return
    setActiveTab(tab)
    router.replace(`/(auth)/${groupId}/accueil/${tab}`)
  }

  return (
    <View
      style={{ paddingTop: T.spacings['3xl'], paddingBottom: T.spacings.lg }}
    >
      <FlexContainer dir='column' gap='md'>
        <FlexContainer
          dir='row'
          spaceBetween
          center
          style={{ paddingHorizontal: T.spacings.lg }}
        >
          <TouchableOpacity activeOpacity={0.8} onPress={onOpenGroupsModal}>
            <FlexContainer dir='row' gap='xxs' style={{ alignItems: 'center' }}>
              <Image
                source={group?.photoURL}
                style={{ width: 36, height: 36, borderRadius: 999 }}
                contentFit='cover'
              />
              <ThemeText
                typo='h2'
                color='greenPrimary'
                style={{
                  marginLeft: 8,
                  flexShrink: 1,
                  flex: 0
                }}
                numberOfLines={1}
              >
                {group?.name ?? 'Mon groupe'}
              </ThemeText>
              <ChevronDown
                size={24}
                color={T.colors.greenPrimary}
                style={{ marginTop: 2 }}
              />
            </FlexContainer>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push(`/(auth)/profil`)}
            activeOpacity={0.8}
          >
            <Avatar
              name={appUser?.displayName ?? '?'}
              photoURL={appUser?.photoURL}
            />
          </TouchableOpacity>
        </FlexContainer>
        <FlexContainer
          dir='row'
          gap='xs'
          style={{ paddingHorizontal: T.spacings.lg }}
        >
          {TABS.map((tab) => (
            <Pill
              key={tab.key}
              label={tab.label}
              isActive={activeTab === tab.key}
              onPress={() => navigate(tab.key)}
            />
          ))}
        </FlexContainer>
      </FlexContainer>
    </View>
  )
}

const GroupLayout = () => {
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const router = useRouter()
  const { groups } = useGroups()
  const groupsModalRef = useRef<TrueSheet>(null)

  const groupsWithCurrentInFirst = [
    ...groups.filter((g) => g.id === groupId),
    ...groups.filter((g) => g.id !== groupId)
  ]

  return (
    <View style={layout.root}>
      <GroupHeader
        groupId={groupId}
        onOpenGroupsModal={() => groupsModalRef.current?.present()}
      />
      <View style={layout.content}>
        <Slot />
      </View>
      <TrueSheet
        ref={groupsModalRef}
        detents={[groups.length > 4 ? 0.55 : 'auto']}
        backgroundColor='transparent'
        elevation={0}
        scrollable={groups.length > 4}
        grabberOptions={{
          height: 4,
          topMargin: 12,
          color: '#DDD',
          adaptive: false
        }}
        style={styles.sheet}
      >
        <View style={styles.container}>
          <ScrollView
            style={{
              flex: groups.length > 4 ? 1 : undefined,
              borderTopLeftRadius: 36,
              borderTopRightRadius: 36,
              paddingTop: T.spacings['xl']
            }}
            contentContainerStyle={{
              paddingBottom: T.spacings.md
            }}
            showsVerticalScrollIndicator={false}
          >
            {groupsWithCurrentInFirst.map((group, index) => (
              <TouchableOpacity
                key={group.id}
                activeOpacity={0.7}
                onPress={() => {
                  groupsModalRef.current?.dismiss()
                  router.replace(`/(auth)/${group.id}/accueil/calendrier`)
                }}
                style={{
                  paddingHorizontal: T.spacings.lg,
                  paddingVertical: T.spacings.sm
                }}
              >
                <FlexContainer dir='row' gap='sm' center>
                  <Image
                    source={group.photoURL}
                    style={{ width: 44, height: 44, borderRadius: 999 }}
                    contentFit='cover'
                  />
                  <ThemeText
                    typo='h3'
                    color='darkChill'
                    style={{ flex: 1 }}
                    numberOfLines={1}
                  >
                    {group.name}
                  </ThemeText>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      groupsModalRef.current?.dismiss()
                      router.replace(`/(auth)/${group.id}/accueil/calendrier`)
                      router.push(`/(auth)/${group.id}/parametres`)
                    }}
                    style={{
                      width: 40,
                      height: 40,
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Settings
                      size={28}
                      strokeWidth={1.65}
                      color={T.colors.darkChill}
                    />
                  </TouchableOpacity>
                </FlexContainer>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <View
            style={{
              height: 1,
              backgroundColor: T.colors.greyGreen,
              marginBottom: T.spacings.lg
            }}
          />
          <FlexContainer gap='xxs' style={{ paddingHorizontal: T.spacings.lg }}>
            <Cta
              label='Créer un groupe'
              onPress={() => router.push(`/onboarding/`)}
              variant='primary'
            />
            <Cta
              label='Rejoindre avec un code'
              onPress={() => router.push(`/onboarding/`)}
              variant='ghost'
            />
          </FlexContainer>
        </View>
      </TrueSheet>
    </View>
  )
}

const layout = StyleSheet.create({
  root: {
    flex: 1
  },
  content: {
    flex: 1
  }
})

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: T.spacings.md,
    paddingBottom: T.spacings.xl
  },
  container: {
    flexGrow: 1,
    backgroundColor: T.colors.whiteChill,
    borderRadius: 36,
    paddingBottom: 16
  }
})

export default GroupLayout
