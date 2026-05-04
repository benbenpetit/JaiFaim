import React, { useEffect } from 'react'
import { View, ActivityIndicator } from 'react-native'
import { Stack, router } from 'expo-router'
import { useAuth } from '@/contexts/AuthContext'
import T from '@/constants/theme'

const AuthLayout = () => {
  const { user, loading } = useAuth()

  useEffect(() => {
    if (!loading && !user) router.replace('/onboarding')
  }, [user, loading])

  if (loading) {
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

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: T.colors.yellowPrimary,
          paddingTop: 16
        }
      }}
    />
  )
}

export default AuthLayout
