import { doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db, PATHS } from '@/firebase'
import { useAuth } from '@/contexts/AuthContext'
import type { Slot, SlotMoment, SlotType } from '@/types'
import { useGroup } from '@/contexts/GroupContext'

export const useSlots = (groupId: string) => {
  const { user, appUser, nudgePartner } = useAuth()
  const { group } = useGroup()

  const createSlot = async (
    date: string,
    moment: SlotMoment,
    type: SlotType,
    wantsChef = false
  ): Promise<string> => {
    if (!user || !appUser) throw new Error('Non connecté')

    const id = `${groupId}_${date}_${moment}`
    const now = Date.now()

    const slot: Slot = {
      id,
      date,
      moment,
      type,
      status: 'open',
      wantsChef,

      createdBy: user.uid,
      cookId: type === 'cooking' ? user.uid : null,

      confirmedBy: null,
      reviewedBy: null,

      proposedRecipeIds: [],
      confirmedRecipeId: null,

      confirmedAt: null,
      reviewedAt: null,

      createdAt: now
    }

    await setDoc(doc(db, PATHS.slot(groupId, id)), slot)

    // const label = moment === 'midi' ? 'midi' : 'ce soir'
    // const msg =
    //   type === 'cooking'
    //     ? `${appUser.displayName} va cuisiner ${label} le ${formatDate(date)} 👨‍🍳`
    //     : `${appUser.displayName} est dispo ${label} le ${formatDate(date)} — qui cuisine ? 🍽`

    // await nudgePartner(groupId, msg)

    return id
  }

  const proposeRecipes = async (slotId: string, recipeIds: string[]) => {
    if (!user || !appUser) return

    await updateDoc(doc(db, PATHS.slot(groupId, slotId)), {
      proposedRecipeIds: recipeIds,
      cookId: user.uid,
      status: 'proposed',
      confirmedRecipeId: null,
      confirmedBy: null,
      confirmedAt: null
    })

    await nudgePartner(
      groupId,
      group?.name,
      `${appUser.displayName} vient de proposer des recettes ! 👨‍🍳`
    )
  }

  const confirmRecipe = async (slotId: string, recipeId: string) => {
    if (!user || !appUser) return

    await updateDoc(doc(db, PATHS.slot(groupId, slotId)), {
      confirmedRecipeId: recipeId,
      confirmedBy: user.uid,
      confirmedAt: Date.now(),
      status: 'confirmed'
    })

    await nudgePartner(
      groupId,
      group?.name,
      `${appUser.displayName} a validé une recette 💕`
    )
  }

  const unconfirm = async (slotId: string) => {
    await updateDoc(doc(db, PATHS.slot(groupId, slotId)), {
      confirmedRecipeId: null,
      confirmedBy: null,
      confirmedAt: null,
      status: 'proposed'
    })
  }

  const leaveReview = async (
    slotId: string,
    review: string,
    rating: number
  ) => {
    if (!user) return

    await updateDoc(doc(db, PATHS.slot(groupId, slotId)), {
      review,
      rating,
      reviewedBy: user.uid,
      reviewedAt: Date.now(),
      status: 'done'
    })
  }

  const deleteSlot = async (slotId: string) => {
    await deleteDoc(doc(db, PATHS.slot(groupId, slotId)))
  }

  const claimCook = async (slotId: string) => {
    if (!user || !appUser) return

    await updateDoc(doc(db, PATHS.slot(groupId, slotId)), {
      cookId: user.uid,
      type: 'cooking'
    })

    await nudgePartner(
      groupId,
      group?.name,
      `${appUser.displayName} va cuisiner ! 👨‍🍳`
    )
  }

  return {
    createSlot,
    proposeRecipes,
    confirmRecipe,
    unconfirm,
    leaveReview,
    deleteSlot,
    claimCook
  }
}

const formatDate = (dk: string): string => {
  const [, m, d] = dk.split('-')
  const MONTHS = [
    'jan',
    'fév',
    'mar',
    'avr',
    'mai',
    'jun',
    'jul',
    'aoû',
    'sep',
    'oct',
    'nov',
    'déc'
  ]
  return `${parseInt(d)} ${MONTHS[parseInt(m) - 1]}`
}
