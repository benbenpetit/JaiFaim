import { useEffect } from 'react'
import { router, useLocalSearchParams } from 'expo-router'

const GroupIndex = () => {
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  useEffect(() => {
    if (groupId) router.replace(`/(auth)/${groupId}/accueil/calendrier`)
  }, [groupId])
  return null
}

export default GroupIndex
