import { initializeApp, getApps, getApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
// @ts-ignore
import { getReactNativePersistence, initializeAuth } from 'firebase/auth'
import AsyncStorage from '@react-native-async-storage/async-storage'
import config from '@/config'

const firebaseConfig = {
  apiKey: config.apiKey,
  authDomain: config.authDomain,
  projectId: config.projectId,
  storageBucket: config.storageBucket,
  messagingSenderId: config.messagingSenderId,
  appId: config.appId,
  measurementId: config.measurementId
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp()

export const db = getFirestore(app)

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
})

// prettier-ignore
export const PATHS = {
  user     : (uid: string) => `users/${uid}`,
  group    : (gid: string) => `groups/${gid}`,
  members  : (gid: string) => `groups/${gid}/members`,
  member   : (gid: string, uid: string) => `groups/${gid}/members/${uid}`,
  recipes  : (gid: string) => `groups/${gid}/recipes`,
  recipe   : (gid: string, rid: string) => `groups/${gid}/recipes/${rid}`,
  slots    : (gid: string) => `groups/${gid}/slots`,
  slot     : (gid: string, sid: string) => `groups/${gid}/slots/${sid}`,
  pushToken: (gid: string, uid: string) => `groups/${gid}/pushTokens/${uid}`,
  badge    : (gid: string, uid: string) => `groups/${gid}/badges/${uid}`
}
