import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode
} from 'react'
import { doc, collection, onSnapshot, setDoc } from 'firebase/firestore'
import { db, PATHS } from '@/firebase'
import type { Group, GroupMember, Recipe, Slot } from '@/types'

interface GroupCtx {
  group: Group | null
  members: GroupMember[]
  recipes: Recipe[]
  slots: Slot[]
  loading: boolean
  updateGroup: (updates: Partial<Group>) => Promise<void>
}

const GroupContext = createContext<GroupCtx | null>(null)
export const useGroup = () => {
  const c = useContext(GroupContext)
  if (!c) throw new Error('useGroup must be inside GroupProvider')
  return c
}

export const GroupProvider = ({
  groupId,
  children
}: {
  groupId: string
  children: ReactNode
}) => {
  const [group, setGroup] = useState<Group | null>(null)
  const [members, setMembers] = useState<GroupMember[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!groupId) return

    const u1 = onSnapshot(doc(db, PATHS.group(groupId)), (snap) => {
      if (snap.exists()) setGroup({ id: snap.id, ...snap.data() } as Group)
    })

    const u2 = onSnapshot(collection(db, PATHS.members(groupId)), (snap) => {
      setMembers(
        snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as GroupMember)
      )
    })

    const u3 = onSnapshot(collection(db, PATHS.recipes(groupId)), (snap) => {
      const arr = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Recipe)
      arr.sort((a, b) => b.createdAt - a.createdAt)
      setRecipes(arr)
    })

    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const cutoff = thirtyDaysAgo.toISOString().split('T')[0]

    const u4 = onSnapshot(collection(db, PATHS.slots(groupId)), (snap) => {
      const arr = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Slot)
        .filter((s) => s.date >= cutoff)
        .sort((a, b) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date)
          return a.moment === 'midi' ? -1 : 1
        })
      setSlots(arr)
      setLoading(false)
    })

    return () => {
      u1()
      u2()
      u3()
      u4()
    }
  }, [groupId])

  const updateGroup = async (updates: Partial<Group>) => {
    if (!group) return
    await setDoc(doc(db, PATHS.group(group.id)), updates, { merge: true })
    setGroup((prev) => (prev ? { ...prev, ...updates } : prev))
  }

  return (
    <GroupContext.Provider
      value={{ group, members, recipes, slots, loading, updateGroup }}
    >
      {children}
    </GroupContext.Provider>
  )
}
