import { useEffect } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuth } from '@/contexts/AuthContext'
import T from '@/constants/theme'

const RootIndex = () => {
  const router = useRouter()
  const { user, appUser, loading } = useAuth()

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace('/onboarding')
      return
    }
    if (!appUser) return
    if (appUser.groupIds?.length > 0) {
      router.replace(`/(auth)/${appUser.groupIds[0]}`)
    } else {
      router.replace('/onboarding')
    }
  }, [user, appUser, loading, router])

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: T.colors.yellowPrimary,
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <ActivityIndicator color={T.colors.greenPrimary} size='large' />
    </View>
  )
}

export default RootIndex
