import { StatusBar } from 'expo-status-bar'
import { AuthProvider } from '@/contexts/AuthContext'
import { Stack, usePathname } from 'expo-router'
import T from '@/constants/theme'
import { useEffect } from 'react'
import { Alert, BackHandler } from 'react-native'

const RootLayout = () => {
  const pathname = usePathname()

  const MAIN_TABS = ['calendrier', 'courses', 'recettes']
  const isMainTab = MAIN_TABS.some((tab) => pathname.endsWith(`/${tab}`))

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (isMainTab) {
          Alert.alert(
            "Quitter l'application",
            'Voulez-vous vraiment quitter ?',
            [
              { text: 'Annuler', style: 'cancel' },
              {
                text: 'Quitter',
                style: 'destructive',
                onPress: () => BackHandler.exitApp()
              }
            ]
          )
          return true
        }
        return false
      }
    )

    return () => subscription.remove()
  }, [isMainTab])

  return (
    <AuthProvider>
      <StatusBar style='dark' />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: T.colors.yellowPrimary }
        }}
      >
        <Stack.Screen name='index' />
        <Stack.Screen name='onboarding' options={{ animation: 'fade' }} />
        <Stack.Screen name='(auth)' options={{ animation: 'fade' }} />
      </Stack>
    </AuthProvider>
  )
}

export default RootLayout
