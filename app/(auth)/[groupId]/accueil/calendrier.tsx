import React, { useMemo, useRef, useState } from 'react'
import { StyleSheet, ScrollView, Alert } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useGroup } from '@/contexts/GroupContext'
import { useAuth } from '@/contexts/AuthContext'
import { useSlots } from '@/hooks/use-slots'
import {
  Calendar,
  SlotSection,
  SlotCard,
  ThemeText,
  FlexContainer,
  SlotEmptyCard,
  ProposalsModal,
  RecipeDetailModal
} from '@/components'
import T from '@/constants/theme'
import { Recipe, Slot, SlotMoment } from '@/types'
import { getTodayKey, toDateKey } from '@/utils/date'
import { DayIndicators } from '@/components/ui/calendar/Calendar'
import { TrueSheet } from '@lodev09/react-native-true-sheet'
import { AddSlotModal } from '@/components/ui/calendar/AddSlotModal'
import { SlotModal } from '@/components/ui/calendar/SlotModal'

const CalendrierScreen = () => {
  const { groupId } = useLocalSearchParams<{ groupId: string }>()
  const { slots, members, recipes } = useGroup()
  const { createSlot, proposeRecipes, confirmRecipe, deleteSlot } =
    useSlots(groupId)

  const [slotsHeight, setSlotsHeight] = useState<number | null>(null)
  const [isExpanded, setExpanded] = useState(false)
  const [selectedDate, setSelected] = useState(new Date())

  const addRecipeModalRef = useRef<TrueSheet>(null)
  const [currentSlotMoment, setCurrentSlotMoment] = useState<SlotMoment>('midi')

  const slotModalRef = useRef<TrueSheet>(null)
  const [currentSlotId, setCurrentSlotId] = useState<string | null>(null)
  const currentSlot = useMemo(() => {
    if (!currentSlotId) return null
    return slots.find((s) => s.id === currentSlotId) || null
  }, [currentSlotId, slots])

  const proposeModalRef = useRef<TrueSheet>(null)

  const recipeDetailModalRef = useRef<TrueSheet>(null)
  const [currentRecipe, setCurrentRecipe] = useState<Recipe | null>(null)

  const indicators = useMemo(() => {
    const map: Record<string, DayIndicators> = {}
    slots.forEach((slot) => {
      if (!map[slot.date]) map[slot.date] = {}
      map[slot.date][slot.moment] = slot.status
    })
    return map
  }, [slots])

  const daySlots = slots
    .filter((s) => s.date === toDateKey(selectedDate))
    .sort((a, b) => (a.moment === 'midi' ? -1 : 1))

  const handleOpenAddModal = (moment: SlotMoment) => {
    setCurrentSlotMoment(moment)
    addRecipeModalRef.current?.present()
  }

  const handleAddSlot = async (
    type: 'cooking' | 'available',
    wantsChef: boolean
  ) => {
    addRecipeModalRef.current?.dismiss()
    try {
      await createSlot(
        toDateKey(selectedDate),
        currentSlotMoment,
        type,
        wantsChef
      )
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    }
  }

  const handleSendProposals = async (recipeIds: string[]) => {
    if (!currentSlot) return
    try {
      await proposeRecipes(currentSlot.id, recipeIds)
      slotModalRef.current?.dismiss()
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    }
  }

  const handleConfirm = async (recipeId: string) => {
    if (!currentSlot) return
    const recipe = recipes.find((r) => r.id === recipeId)
    if (!recipe) {
      Alert.alert('Erreur', 'Recette introuvable')
      return
    }

    try {
      await confirmRecipe(currentSlot.id, recipe.id)
      proposeModalRef.current?.dismiss()
    } catch (e: any) {
      Alert.alert('Erreur', e.message)
    }
  }

  const handleDeleteSlot = (slot: Slot) => {
    Alert.alert('Supprimer ?', '', [
      { text: 'Non' },
      {
        text: 'Oui',
        style: 'destructive',
        onPress: () => deleteSlot(slot.id)
      }
    ])
  }

  return (
    <FlexContainer fill gap='xs'>
      <Calendar
        isExpanded={isExpanded}
        setIsExpanded={setExpanded}
        selectedDate={selectedDate}
        onDateSelect={setSelected}
        indicators={indicators}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.container,
          slotsHeight && isExpanded ? { minHeight: slotsHeight } : { flex: 1 }
        ]}
        onLayout={(e) => {
          if (!isExpanded && slotsHeight !== e.nativeEvent.layout.height) {
            setSlotsHeight(e.nativeEvent.layout.height)
          }
        }}
      >
        <FlexContainer gap='lg' fill>
          <ThemeText typo='h3' color='greenPrimary'>
            {selectedDate
              .toLocaleDateString('fr-FR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long'
              })
              .replace(/^\w/, (c) => c.toUpperCase())}
          </ThemeText>
          <FlexContainer gap='md' fill>
            {(['midi', 'soir'] as SlotMoment[]).map((moment) => {
              const slot = daySlots.find(
                (s) => s.date === toDateKey(selectedDate) && s.moment === moment
              )
              const isPast = toDateKey(selectedDate) < getTodayKey()

              return (
                <SlotSection key={moment} title={moment} style={{ flex: 1 }}>
                  {slot ? (
                    <SlotCard
                      slot={slot}
                      creator={members.find((m) => m.uid === slot?.createdBy)}
                      proposedRecipes={
                        slot.proposedRecipeIds
                          .map((id) => recipes.find((r) => r.id === id))
                          .filter(Boolean) as typeof recipes
                      }
                      confirmedRecipe={recipes.find(
                        (r) => r.id === slot.confirmedRecipeId
                      )}
                      onDelete={() => handleDeleteSlot(slot)}
                      onOpenEdit={() => {
                        setCurrentSlotId(slot.id)
                        slotModalRef.current?.present()
                      }}
                      onPressVote={() => {
                        setCurrentSlotId(slot.id)
                        proposeModalRef.current?.present()
                      }}
                      onPressRecipe={() => {
                        const recipe = recipes.find(
                          (r) => r.id === slot.confirmedRecipeId
                        )
                        if (recipe) {
                          setCurrentRecipe(recipe)
                          recipeDetailModalRef.current?.present()
                        }
                      }}
                    />
                  ) : (
                    <SlotEmptyCard
                      onAddSlot={() => handleOpenAddModal(moment)}
                      isPast={isPast}
                    />
                  )}
                </SlotSection>
              )
            })}
          </FlexContainer>
        </FlexContainer>
      </ScrollView>

      <AddSlotModal ref={addRecipeModalRef} onAdd={handleAddSlot} />

      <SlotModal
        ref={slotModalRef}
        slot={currentSlot}
        isMySlot={currentSlot?.createdBy === useAuth().user?.uid}
        onSubmitProposals={handleSendProposals}
      />

      <ProposalsModal
        ref={proposeModalRef}
        proposedRecipes={
          currentSlot?.proposedRecipeIds
            .map((id) => recipes.find((r) => r.id === id))
            .filter(Boolean) as typeof recipes
        }
        onConfirm={handleConfirm}
      />

      <RecipeDetailModal ref={recipeDetailModalRef} recipe={currentRecipe} />
    </FlexContainer>
  )
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: T.colors.whiteChill,
    boxShadow: '0px 0px 10px -4px rgba(0, 0, 0, 0.12)',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36
  },
  container: {
    paddingHorizontal: T.spacings.lg,
    paddingTop: T.spacings.xl,
    paddingBottom: T.spacings['3xl']
  }
})

export default CalendrierScreen
