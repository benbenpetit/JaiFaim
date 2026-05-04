import { Stack, useLocalSearchParams } from 'expo-router'
import { GroupProvider } from '@/contexts/GroupContext'
import T from '@/constants/theme'

const GroupLayout = () => {
  const { groupId } = useLocalSearchParams<{ groupId: string }>()

  return (
    <GroupProvider groupId={groupId}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: T.colors.yellowPrimary
          }
        }}
      />
    </GroupProvider>
  )
}

export default GroupLayout
