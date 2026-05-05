import { doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db, PATHS } from '@/firebase'
import { useAuth } from '@/contexts/AuthContext'
import type { Recipe, Ingredient } from '@/types'
import config from '@/config'

const resolveTikTokUrl = async (url: string): Promise<string> => {
  if (url.includes('/@') && url.includes('/video/')) return url

  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow'
    })
    return res.url
  } catch {
    return url
  }
}

export interface OEmbedResult {
  title: string
  caption: string
  thumbnail: string | null
}

export const fetchTikTokOEmbed = async (
  url: string
): Promise<OEmbedResult | null> => {
  const resolvedUrl = await resolveTikTokUrl(url)
  if (resolvedUrl.includes('/photo/')) {
    throw new Error('PHOTO_NOT_SUPPORTED')
  }
  const res = await fetch(
    `https://www.tiktok.com/oembed?url=${encodeURIComponent(resolvedUrl)}`
  )
  if (!res.ok) return null
  const data = await res.json()
  return {
    title: data.title || '',
    caption: data.title || '',
    thumbnail: data.thumbnail_url || null
  }
}

export interface ExtractedRecipe {
  title: string
  description: string
  colorId: string
  ingredients: Ingredient[]
  instructions: string
  tags: string[]
}

export const extractRecipeWithGemini = async (
  caption: string,
  videoTitle: string
): Promise<ExtractedRecipe | null> => {
  if (!caption && !videoTitle) return null

  const prompt = `Tu es un assistant qui extrait des recettes depuis des descriptions de vidéos TikTok.

Voici le titre/caption d'une vidéo TikTok de cuisine :
---
Titre: ${videoTitle}
Caption: ${caption}
---

Extrait les informations de recette si présentes. Réponds UNIQUEMENT en JSON valide, sans markdown, sans écrire optionnel, avec cette structure exacte :
{
  "title": "Nom de la recette",
  "description": "Courte description (une phrase max)",
  "colorId": "id du tableau en fonction de ce que tu peux deviner de la recette",
  "ingredients": [
    {
      "name": "nom",
      "quantity": "quantité écrit en attaché (ex: 200g, 1kg, 100ml, 3c., convertir cup/tasse en g ou l ou cl etc.., ou un chiffre/nombre) ou null, mais pas de quantité comme 'une poignée' ou 'un peu' ou 'gousse' ou 'unité' ou autre qui ne peut pas être mis en attaché",
      "category": "féculents/légumineuses/légumes/fruits/fromages/viandes/poissons/épices/autre (ex: concentré de tomate = tomate etc.)",
      "normalized": "nom générique si nécessaire pour les ingrediénts trop précis (ex: pâtes pour spaghetti/farfalles/complètes, riz pour riz basmati/jasmin, )"
    }
  ],
  "instructions": "étape 1\nétape 2",
  "tags": ["<60mins", "végé", "hiver", etc.],
}

Tableau des couleurs pour colorId : [
  { id: 'accent-1', color: '#7a5738', label: 'marron', isInverted: true },
  { id: 'accent-2', color: '#C0491A', label: 'orange', isInverted: true },
  { id: 'accent-3', color: '#F13B3E', label: 'rouge', isInverted: true },
  { id: 'accent-4', color: '#FFCC00', label: 'jaune foncé' },
  { id: 'accent-5', color: '#fff530', label: 'jaune clair' },
  { id: 'accent-6', color: '#D9F677', label: 'vert clair' },
  { id: 'accent-7', color: '#3E442B', label: 'vert foncé', isInverted: true },
  { id: 'accent-8', color: '#33A0FF', label: 'bleu', isInverted: true },
  { id: 'accent-9', color: '#253C78', label: 'indigo', isInverted: true },
  { id: 'accent-10', color: '#9D7AAE', label: 'violet', isInverted: true },
  { id: 'accent-11', color: '#eedcf7', label: 'rose' }
]
Tag obligatoire : <30mins ou <60mins ou <90mins ou <120mins ou >120mins
Tags possibles: végé, vegan, hiver, été, spicy, healthy, gourmand, fromages, facile
Si les ingrédients/instructions ne sont pas dans la caption, mets des tableaux vides.`

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 1024 }
        })
      }
    )
    if (!res.ok) {
      if (res.status === 503) throw new Error('GEMINI_UNAVAILABLE')
      return null
    }
    const data = await res.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    const clean = text.replace(/```json|```/g, '').trim()
    const sanitized = clean
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/"([\s\S]*?)"/g, (match: string) =>
        match.replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')
      )
    const parsed = JSON.parse(sanitized)
    if (parsed === null) return null
    return parsed as ExtractedRecipe
  } catch (e: any) {
    if (e.message === 'GEMINI_UNAVAILABLE') throw e
    return null
  }
}

export const useRecipes = (groupId: string) => {
  const { user } = useAuth()

  const addRecipe = async (
    data: Omit<Recipe, 'id' | 'addedBy' | 'createdAt' | 'updatedAt'>
  ): Promise<string> => {
    if (!user) throw new Error('Non connecté')

    const id = `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const now = Date.now()

    const recipe: Recipe = {
      ...data,
      id,
      addedBy: user.uid,
      createdAt: now,
      updatedAt: now
    }

    await setDoc(doc(db, PATHS.recipe(groupId, id)), recipe)
    return id
  }

  const updateRecipe = async (id: string, data: Partial<Recipe>) => {
    if (!user) return

    await updateDoc(doc(db, PATHS.recipe(groupId, id)), {
      ...data,
      updatedAt: Date.now()
    })
  }

  const deleteRecipe = async (id: string) => {
    if (!user) return

    await deleteDoc(doc(db, PATHS.recipe(groupId, id)))
  }

  return {
    addRecipe,
    updateRecipe,
    deleteRecipe
  }
}
