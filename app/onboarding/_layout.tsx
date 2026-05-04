import { Stack } from 'expo-router'
import T from '@/constants/theme'

const OnboardingLayout = () => {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: T.colors.yellowPrimary },
        animation: 'slide_from_right'
      }}
    />
  )
}

export default OnboardingLayout
