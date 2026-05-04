export interface AppUser {
  uid: string
  displayName: string
  photoURL: string | null
  email: string | null
  isAnonymous: boolean
  groupIds: string[]
  createdAt: number
}

export interface Group {
  id: string
  photoURL: string | null
  name: string
  code: string
  createdBy: string
  membersCount: number
  createdAt: number
}

export interface GroupMember {
  uid: string
  displayName: string
  photoURL: string | null
  role: 'admin' | 'member'
  joinedAt: number
}

export interface Ingredient {
  name: string
  quantity: string | null
  normalized: string
  category: string
}

export interface FilterGroup {
  key: string
  label: string
  tags: string[]
}

export interface RecipeFilters {
  tagGroups: FilterGroup[]
  ingredientGroups: FilterGroup[]
}

export interface Recipe {
  id: string
  colorId: string
  title: string
  description: string | null
  thumbnail: string
  tiktokUrl: string | null
  tags: string[]
  ingredients: Ingredient[]
  instructions: string
  addedBy: string
  createdAt: number
  updatedAt: number
}

export type SlotMoment = 'midi' | 'soir'

export type SlotType = 'cooking' | 'available'

export type SlotStatus = 'open' | 'proposed' | 'confirmed' | 'done'

export interface Slot {
  id: string
  date: string
  moment: SlotMoment
  type: SlotType
  status: SlotStatus
  wantsChef: boolean

  createdBy: string
  cookId: string | null
  confirmedBy: string | null
  reviewedBy: string | null

  proposedRecipeIds: string[]
  confirmedRecipeId: string | null

  createdAt: number
  confirmedAt: number | null
  reviewedAt: number | null
}

export interface ShoppingItem {
  ingredientName: string
  quantity: string | null
  recipeName: string
  recipeId: string
}

export interface PushTokenDoc {
  token: string
  updatedAt: number
}

export interface BadgeDoc {
  count: number
  updatedAt: number
}

export type ColorLabel =
  | 'greenPrimary'
  | 'greenSecondary'
  | 'greenSoft'
  | 'yellowPrimary'
  | 'pink'
  | 'red'
  | 'whiteChill'
  | 'white'
  | 'darkChill'
  | 'greyGreen'
  | 'grey'
  | 'greySoft'

export type TypoLabel =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'pp'
  | 'small'

export type SpacingSize =
  | 'xxs'
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '2xxl'
  | '3xl'
  | '4xl'
