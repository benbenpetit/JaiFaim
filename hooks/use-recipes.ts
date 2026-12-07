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

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'

const decodeHtml = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')

const getMeta = (html: string, prop: string): string | null => {
  // gère les deux ordres d'attributs (property avant ou après content)
  const a = html.match(
    new RegExp(
      `<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']*)["']`,
      'i'
    )
  )
  const b = html.match(
    new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${prop}["']`,
      'i'
    )
  )
  const v = a?.[1] ?? b?.[1]
  return v ? decodeHtml(v) : null
}

const parseRehydration = (html: string): OEmbedResult | null => {
  const m = html.match(
    /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/
  )
  if (!m) return null
  try {
    const json = JSON.parse(m[1])
    const item =
      json?.__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct
    if (!item) return null
    const desc: string = item.desc || ''
    return {
      title: desc,
      caption: desc,
      thumbnail: item.video?.cover || item.video?.originCover || null
    }
  } catch {
    return null
  }
}

const makeTitle = (desc: string) =>
  desc
    .split('\n')[0] // première ligne
    .split('#')[0] // avant les hashtags
    .trim()
    .slice(0, 80)

export const fetchTikTokOEmbed = async (
  url: string
): Promise<OEmbedResult | null> => {
  const resolvedUrl = await resolveTikTokUrl(url)
  if (resolvedUrl.includes('/photo/')) {
    throw new Error('PHOTO_NOT_SUPPORTED')
  }

  try {
    const res = await fetch(resolvedUrl, {
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8'
      }
    })
    if (res.ok) {
      const html = await res.text()

      const fromJson = parseRehydration(html)
      if (fromJson && (fromJson.caption || fromJson.thumbnail)) {
        return { ...fromJson, title: makeTitle(fromJson.caption) }
      }

      const caption = getMeta(html, 'og:description') || ''
      const thumbnail = getMeta(html, 'og:image')
      if (caption || thumbnail) {
        return { title: makeTitle(caption), caption, thumbnail }
      }
    }
  } catch {
    return null
  }

  try {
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
  } catch {
    return null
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

/**
 * Codes d'erreur levés par extractRecipeWithGemini :
 * - GEMINI_UNAVAILABLE : 503 (modèle surchargé), après retries
 * - GEMINI_TIMEOUT     : pas de réponse dans le délai
 * - GEMINI_QUOTA       : 429 (quota / limite de requêtes)
 * - GEMINI_HTTP_xxx    : autre erreur HTTP (400 = requête invalide, 404 = modèle inconnu...)
 */
const GEMINI_TIMEOUT_MS = 15000
const GEMINI_RETRY_DELAYS = [2000, 4000, 8000] // retries sur 503, par modèle

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const callGemini = async (model: string, prompt: string): Promise<string> => {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), GEMINI_TIMEOUT_MS)

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json'
            // thinkingConfig: { thinkingBudget: 0 }
          }
        }),
        signal: ctrl.signal
      }
    )

    if (!res.ok) {
      console.log(`[gemini] ${model} status`, res.status, await res.text())
      if (res.status === 429) throw new Error('GEMINI_QUOTA')
      if (res.status === 503) throw new Error('GEMINI_UNAVAILABLE')
      throw new Error(`GEMINI_HTTP_${res.status}`)
    }

    const data = await res.json()
    const candidate = data.candidates?.[0]
    const text: string = (candidate?.content?.parts ?? [])
      .map((p: { text?: string }) => p.text || '')
      .join('')

    if (!text) {
      console.log(
        `[gemini] ${model} réponse vide`,
        candidate?.finishReason,
        data.promptFeedback
      )
    }
    return text
  } catch (e: any) {
    if (e.name === 'AbortError') throw new Error('GEMINI_TIMEOUT')
    throw e
  } finally {
    clearTimeout(timer)
  }
}

// Essaie chaque modèle dans l'ordre ; retry sur 503 uniquement.
const generateWithFallback = async (prompt: string): Promise<string> => {
  const models = [config.geminiModel, config.geminiFallbackModel].filter(
    Boolean
  ) as string[]

  let lastError: Error = new Error('GEMINI_UNAVAILABLE')

  for (const model of models) {
    for (let attempt = 0; attempt <= GEMINI_RETRY_DELAYS.length; attempt++) {
      try {
        return await callGemini(model, prompt)
      } catch (e: any) {
        lastError = e
        const canRetry =
          e.message === 'GEMINI_UNAVAILABLE' &&
          attempt < GEMINI_RETRY_DELAYS.length
        if (!canRetry) break // passe au modèle suivant
        await sleep(GEMINI_RETRY_DELAYS[attempt])
      }
    }
  }

  throw lastError
}

// Échappe les retours à la ligne / tabulations bruts à l'intérieur des chaînes JSON
const escapeControlCharsInStrings = (json: string): string => {
  let out = ''
  let inString = false
  let escaped = false

  for (const ch of json) {
    if (!inString) {
      if (ch === '"') inString = true
      out += ch
      continue
    }

    if (escaped) {
      out += ch
      escaped = false
    } else if (ch === '\\') {
      out += ch
      escaped = true
    } else if (ch === '"') {
      out += ch
      inString = false
    } else if (ch === '\n') {
      out += '\\n'
    } else if (ch === '\r') {
      out += '\\r'
    } else if (ch === '\t') {
      out += '\\t'
    } else if (ch < ' ') {
      out += `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`
    } else {
      out += ch
    }
  }

  return out
}

const parseGeminiJson = (text: string): ExtractedRecipe | null => {
  try {
    return JSON.parse(text)
  } catch {
    // réponse avec retours à la ligne bruts : on nettoie puis on réessaie
    return JSON.parse(escapeControlCharsInStrings(text))
  }
}

export const extractRecipeWithGemini = async (
  caption: string,
  videoTitle: string
): Promise<ExtractedRecipe | null> => {
  console.log('extractRecipeWithGemini', { caption, videoTitle })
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

  // Les erreurs réseau/Gemini remontent au composant (codes GEMINI_*)
  const text = await generateWithFallback(prompt)
  console.log('[gemini] raw', text)

  if (!text) return null

  try {
    const parsed = parseGeminiJson(text)
    return parsed ? (parsed as ExtractedRecipe) : null
  } catch (e) {
    console.log('[gemini] JSON invalide', e)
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