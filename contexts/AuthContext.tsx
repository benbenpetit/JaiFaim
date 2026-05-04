import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode
} from 'react'
import {
  signInAnonymously,
  linkWithCredential,
  EmailAuthProvider,
  onAuthStateChanged,
  signOut,
  User as FBUser,
  GoogleAuthProvider,
  signInWithCredential
} from 'firebase/auth'
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion,
  collection,
  getDocs,
  deleteDoc,
  increment,
  arrayRemove
} from 'firebase/firestore'
import * as Device from 'expo-device'
import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { auth, db, PATHS } from '@/firebase'
import type { AppUser, Group } from '@/types'
import { GoogleSignin } from '@react-native-google-signin/google-signin'

let Notifications: any = null
try {
  Notifications = require('expo-notifications')
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true
    })
  })
} catch (e) {
  console.log('Notifications not supported')
}

interface AuthCtx {
  user: FBUser | null
  appUser: AppUser | null
  loading: boolean
  signInAnon: () => Promise<void>
  signInWithGoogle: () => Promise<void>
  linkEmail: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  updateUser: (updates: Partial<AppUser>) => Promise<void>
  getGroup: (code: string) => Promise<Group | null>
  createGroup: (
    name: string,
    image: string | null,
    displayName: string,
    photoURL: string | null
  ) => Promise<string>
  joinGroup: (
    code: string,
    displayName: string,
    photoURL: string | null
  ) => Promise<Group>
  leaveGroup: (groupId: string) => Promise<void>
  removeMemberFromGroup: (groupId: string, memberUid: string) => Promise<void>
  nudgePartner: (
    groupId: string,
    title: string | null | undefined,
    message: string
  ) => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export const useAuth = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be inside AuthProvider')
  return c
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FBUser | null>(null)
  const [appUser, setAppUser] = useState<AppUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    GoogleSignin.configure({
      webClientId:
        '353099274105-e3s1t3n5io7nn3mdrng5c7ieinmkigvo.apps.googleusercontent.com'
    })
  }, [])

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser)
      if (fbUser) {
        const ref = doc(db, PATHS.user(fbUser.uid))
        const snap = await getDoc(ref)
        if (snap.exists()) {
          setAppUser(snap.data() as AppUser)
        } else {
          await setDoc(
            ref,
            {
              uid: fbUser.uid,
              displayName: fbUser.displayName || 'Anonyme',
              photoURL: fbUser.photoURL,
              email: fbUser.email,
              isAnonymous: fbUser.isAnonymous,
              createdAt: Date.now()
            },
            { merge: true }
          )
          const fresh = await getDoc(ref)
          setAppUser({ groupIds: [], ...fresh.data() } as unknown as AppUser)
        }
      } else {
        setAppUser(null)
      }
      setLoading(false)
    })
    return unsub
  }, [])

  const registerPush = async (groupId: string, uid: string) => {
    if (!Notifications) return
    if (!Device.isDevice) return
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId
    if (!projectId) return
    try {
      const { status } = await Notifications.requestPermissionsAsync()
      if (status !== 'granted') return
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250]
        })
      }
      const token = (await Notifications.getExpoPushTokenAsync({ projectId }))
        .data
      await setDoc(doc(db, PATHS.pushToken(groupId, uid)), {
        token,
        updatedAt: Date.now()
      })
    } catch (error) {
      console.error('Error registering push notification:', error)
    }
  }

  const signInAnon = async () => {
    if (auth.currentUser) return
    await signInAnonymously(auth)
  }

  const signInWithGoogle = async () => {
    const userInfo = await GoogleSignin.signIn()
    const idToken = userInfo.data?.idToken
    const googleUser = userInfo.data?.user
    if (!idToken) throw new Error('No ID token')

    const credential = GoogleAuthProvider.credential(idToken)
    const currentUser = auth.currentUser

    if (!currentUser) {
      await signInWithCredential(auth, credential)
      return
    }

    try {
      await linkWithCredential(currentUser, credential)

      const fbUser = auth.currentUser!

      const displayName = fbUser.displayName ?? googleUser?.name ?? 'Anonyme'
      const photoURL =
        fbUser.photoURL ??
        googleUser?.photo?.replace(/=s\d+(-c)?$/, '=s192-c') ??
        null

      const updates = {
        displayName,
        photoURL,
        email: fbUser.email,
        isAnonymous: false
      }

      await setDoc(doc(db, PATHS.user(fbUser.uid)), updates, { merge: true })

      for (const groupId of appUser?.groupIds ?? []) {
        await setDoc(
          doc(db, PATHS.member(groupId, fbUser.uid)),
          {
            displayName: updates.displayName,
            photoURL: updates.photoURL
          },
          { merge: true }
        )
      }

      setAppUser((prev) => (prev ? { ...prev, ...updates } : prev))
    } catch (e: any) {
      if (e.code !== 'auth/credential-already-in-use') {
        throw e
      }

      const result = await signInWithCredential(auth, credential)
      const newUser = result.user
      const oldUid = currentUser.uid
      const newUid = newUser.uid

      if (oldUid === newUid) return

      const groupIds = appUser?.groupIds ?? []

      for (const groupId of groupIds) {
        const oldMemberRef = doc(db, PATHS.member(groupId, oldUid))
        const newMemberRef = doc(db, PATHS.member(groupId, newUid))

        const snap = await getDoc(oldMemberRef)

        if (snap.exists()) {
          await setDoc(newMemberRef, {
            ...snap.data(),
            uid: newUid,
            displayName: newUser.displayName,
            photoURL: newUser.photoURL
          })

          await deleteDoc(oldMemberRef)
        }
      }

      await setDoc(
        doc(db, PATHS.user(newUid)),
        {
          uid: newUid,
          displayName: newUser.displayName,
          photoURL: newUser.photoURL,
          email: newUser.email,
          isAnonymous: false,
          groupIds,
          createdAt: Date.now()
        },
        { merge: true }
      )

      await deleteDoc(doc(db, PATHS.user(oldUid)))

      setAppUser({
        uid: newUid,
        displayName: newUser.displayName ?? 'Anonyme',
        photoURL: newUser.photoURL,
        email: newUser.email,
        isAnonymous: false,
        groupIds,
        createdAt: Date.now()
      })
    }
  }

  const linkEmail = async (email: string, password: string) => {
    if (!user) throw new Error('Non connecté')
    const cred = EmailAuthProvider.credential(email, password)
    await linkWithCredential(user, cred)
    await updateDoc(doc(db, PATHS.user(user.uid)), {
      email,
      isAnonymous: false
    })
    setAppUser((prev) => (prev ? { ...prev, email, isAnonymous: false } : prev))
  }

  const logout = async () => {
    await signOut(auth)
  }

  const updateUser = async (updates: Partial<AppUser>) => {
    const currentUser = auth.currentUser
    if (!currentUser) return

    if (updates.displayName || updates.photoURL) {
      const groupIds = appUser?.groupIds ?? []
      for (const groupId of groupIds) {
        const memberRef = doc(db, PATHS.member(groupId, currentUser.uid))
        await updateDoc(memberRef, {
          displayName: updates.displayName ?? currentUser.displayName ?? '',
          photoURL: updates.photoURL ?? currentUser.photoURL ?? null
        })
      }
    }

    await setDoc(doc(db, PATHS.user(currentUser.uid)), updates, { merge: true })
    const fresh = await getDoc(doc(db, PATHS.user(currentUser.uid)))
    setAppUser(fresh.data() as AppUser)
  }

  const getGroup = async (code: string): Promise<Group | null> => {
    if (!auth.currentUser) await signInAnonymously(auth)

    const groupId = `g_${code}`
    const snap = await getDoc(doc(db, PATHS.group(groupId)))
    if (!snap.exists()) return null
    return snap.data() as Group
  }

  const createGroup = async (
    name: string,
    imageUri: string | null,
    displayName: string,
    photoURL: string | null
  ): Promise<string> => {
    const currentUser = auth.currentUser
    if (!currentUser) throw new Error('Non connecté')

    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const groupId = `g_${code}`
    const now = Date.now()

    const groupPhotoURL: string | null = imageUri ?? null

    await setDoc(doc(db, PATHS.group(groupId)), {
      id: groupId,
      name,
      photoURL: groupPhotoURL,
      code,
      createdBy: currentUser.uid,
      membersCount: 1,
      createdAt: now
    })

    await setDoc(doc(db, PATHS.member(groupId, currentUser.uid)), {
      uid: currentUser.uid,
      displayName: displayName,
      photoURL: photoURL,
      role: 'admin',
      joinedAt: now
    })

    await setDoc(
      doc(db, PATHS.user(currentUser.uid)),
      {
        uid: currentUser.uid,
        displayName,
        photoURL,
        email: currentUser.email,
        isAnonymous: currentUser.isAnonymous,
        groupIds: arrayUnion(groupId),
        createdAt: now
      },
      { merge: true }
    )

    setAppUser((prev) =>
      prev
        ? { ...prev, groupIds: [...(prev.groupIds || []), groupId] }
        : {
            uid: currentUser.uid,
            displayName,
            photoURL,
            email: currentUser.email,
            isAnonymous: currentUser.isAnonymous,
            groupIds: [groupId],
            createdAt: now
          }
    )

    await registerPush(groupId, currentUser.uid)
    return code
  }

  const joinGroup = async (
    code: string,
    displayName: string,
    photoURL: string | null
  ): Promise<Group> => {
    const currentUser = auth.currentUser
    if (!currentUser) throw new Error('Non connecté')

    const groupId = `g_${code}`
    const snap = await getDoc(doc(db, PATHS.group(groupId)))
    if (!snap.exists())
      throw new Error('Code invalide — vérifie avec ton groupe !')
    const group = snap.data() as Group
    if (group.membersCount >= 10) throw new Error('Groupe plein !')
    const now = Date.now()

    await setDoc(doc(db, PATHS.member(groupId, currentUser.uid)), {
      uid: currentUser.uid,
      displayName,
      photoURL,
      role: 'member',
      joinedAt: now
    })

    await updateDoc(doc(db, PATHS.group(groupId)), {
      membersCount: group.membersCount + 1
    })

    await setDoc(
      doc(db, PATHS.user(currentUser.uid)),
      {
        uid: currentUser.uid,
        displayName,
        photoURL,
        email: currentUser.email,
        isAnonymous: currentUser.isAnonymous,
        groupIds: arrayUnion(groupId),
        createdAt: now
      },
      { merge: true }
    )

    setAppUser((prev) =>
      prev ? { ...prev, groupIds: [...(prev.groupIds || []), groupId] } : null
    )

    await registerPush(groupId, currentUser.uid)

    await nudgePartner(
      groupId,
      '👋 Nouveau membre',
      `${displayName} a rejoint le groupe !`
    )

    return group
  }

  const leaveGroup = async (groupId: string) => {
    const currentUser = auth.currentUser
    if (!currentUser) throw new Error('Non connecté')

    const callerSnap = await getDoc(
      doc(db, PATHS.member(groupId, currentUser.uid))
    )
    if (!callerSnap.exists()) throw new Error('Pas membre de ce groupe')
    const isAdmin = callerSnap.data().role === 'admin'
    const callerName = callerSnap.data().displayName

    if (isAdmin) {
      const membersSnap = await getDocs(collection(db, PATHS.members(groupId)))
      const otherMember = membersSnap.docs.find((d) => d.id !== currentUser.uid)

      if (otherMember) {
        await updateDoc(doc(db, PATHS.member(groupId, otherMember.id)), {
          role: 'admin'
        })
      }
    }

    await deleteDoc(doc(db, PATHS.member(groupId, currentUser.uid)))
    await updateDoc(doc(db, PATHS.group(groupId)), {
      membersCount: increment(-1)
    })
    await updateDoc(doc(db, PATHS.user(currentUser.uid)), {
      groupIds: arrayRemove(groupId)
    })

    setAppUser((prev) =>
      prev
        ? { ...prev, groupIds: prev.groupIds.filter((id) => id !== groupId) }
        : prev
    )

    await nudgePartner(
      groupId,
      '😪 Triste nouvelle',
      `${callerName} a quitté le groupe`
    )
  }

  const removeMemberFromGroup = async (groupId: string, memberUid: string) => {
    const currentUser = auth.currentUser
    if (!currentUser) throw new Error('Non connecté')

    const callerSnap = await getDoc(
      doc(db, PATHS.member(groupId, currentUser.uid))
    )
    if (!callerSnap.exists() || callerSnap.data().role !== 'admin') {
      throw new Error('Pas les droits')
    }

    await deleteDoc(doc(db, PATHS.member(groupId, memberUid)))
    await updateDoc(doc(db, PATHS.group(groupId)), {
      membersCount: increment(-1)
    })
    await updateDoc(doc(db, PATHS.user(memberUid)), {
      groupIds: arrayRemove(groupId)
    })
  }

  const nudgePartner = async (
    groupId: string,
    title: string | null | undefined,
    message: string
  ) => {
    if (!user) return
    try {
      const tokensSnap = await getDocs(
        collection(db, `groups/${groupId}/pushTokens`)
      )
      const sends: Promise<any>[] = []
      tokensSnap.forEach((d) => {
        if (d.id === user.uid) return
        const { token } = d.data()
        if (!token) return
        sends.push(
          fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: token,
              title: title || 'JaiFaim',
              body: message,
              sound: 'default'
            })
          })
        )
      })
      await Promise.allSettled(sends)
    } catch {}
  }

  return (
    <Ctx.Provider
      value={{
        user,
        appUser,
        loading,
        signInAnon,
        signInWithGoogle,
        linkEmail,
        updateUser,
        logout,
        getGroup,
        createGroup,
        joinGroup,
        leaveGroup,
        removeMemberFromGroup,
        nudgePartner
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
