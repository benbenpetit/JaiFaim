import { useState, useEffect } from 'react'
import { doc, getDoc, onSnapshot } from 'firebase/firestore'
import { db, PATHS } from '@/firebase'
import { useAuth } from '@/contexts/AuthContext'
import type { Group } from '@/types'

export const useGroups = () => {
  const { appUser, user } = useAuth()
  const [groups, setGroups] = useState<Group[]>([])
  const [groupRoles, setGroupRoles] = useState<
    Record<string, 'admin' | 'member'>
  >({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!appUser?.groupIds?.length || !user) {
      setGroups([])
      setLoading(false)
      return
    }

    const unsubs = appUser.groupIds.map((id) =>
      onSnapshot(doc(db, PATHS.group(id)), (snap) => {
        if (!snap.exists()) {
          setGroups((prev) => prev.filter((g) => g.id !== id))
          return
        }
        setGroups((prev) => {
          const existing = prev.findIndex((g) => g.id === id)
          const updated = snap.data() as Group
          if (existing === -1) return [...prev, updated]
          const next = [...prev]
          next[existing] = updated
          return next
        })
      })
    )

    Promise.all(
      appUser.groupIds.map((id) => getDoc(doc(db, PATHS.member(id, user.uid))))
    ).then((memberSnaps) => {
      const roles: Record<string, 'admin' | 'member'> = {}
      memberSnaps.forEach((s, i) => {
        if (s.exists()) roles[appUser.groupIds[i]] = s.data().role
      })
      setGroupRoles(roles)
      setLoading(false)
    })

    return () => unsubs.forEach((u) => u())
  }, [appUser?.groupIds, user?.uid, user])

  useEffect(() => {
    setGroups([])
  }, [appUser?.groupIds])

  return { groups, groupRoles, loading }
}
