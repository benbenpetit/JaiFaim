import { useEffect, useState } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db, PATHS } from '@/firebase'
import type { AppUser } from '@/types'

const cache: Record<string, AppUser> = {}

export const useUsers = (uids: string[]) => {
  const [users, setUsers] = useState<Record<string, AppUser>>({})

  useEffect(() => {
    let isMounted = true

    const fetchUsers = async () => {
      const result: Record<string, AppUser> = {}

      await Promise.all(
        uids.map(async (uid) => {
          if (!uid) return

          if (cache[uid]) {
            result[uid] = cache[uid]
            return
          }

          const snap = await getDoc(doc(db, PATHS.user(uid)))
          if (snap.exists()) {
            const data = snap.data() as AppUser
            cache[uid] = data
            result[uid] = data
          }
        })
      )

      if (isMounted) {
        setUsers(result)
      }
    }

    if (uids.length > 0) {
      fetchUsers()
    }

    return () => {
      isMounted = false
    }
  }, [uids])

  return users
}
