// Shared data shapes for the whole app.
// If you want to know "what does the saved data look like?", start here.

/** The eight stats. Short codes are used everywhere in code and on screen. */
export type StatKey = 'STR' | 'END' | 'VIT' | 'INT' | 'SPR' | 'CHA' | 'DIS' | 'WLT'

export type Rank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S'

export type PaySchedule = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly'
export type PayType = 'hourly' | 'salary'
export type WeightGoal = 'lose' | 'maintain' | 'gain'

/** Everything the Player tells the System during Awakening. Editable in Settings. */
export interface Profile {
  name: string
  age: number
  heightIn: number // total inches (5 ft 10 in = 70)
  weightLb: number
  goalWeightLb: number
  payType: PayType
  hourlyWage: number // used when payType is 'hourly'
  salary: number // yearly, used when payType is 'salary'
  hoursPerWeek: number
  paySchedule: PaySchedule
  state: string // two-letter code, e.g. 'MI'
  savingsGoal: number
  macros: { calories: number; protein: number; carbs: number; fat: number }
}

export interface Settings {
  /** 'all' = every feature open (Boss's build). 'gradual' = story unlock path (public launch). */
  unlockMode: 'all' | 'gradual'
  questsPerDay: number // standard quests per day, 3 to 5. Mental quests match this number.
  sickDayCap: number // soft cap per calendar month
  homeView: 'radar' | 'body' // which stat picture Home shows ('body' needs the Body Scan item)
}

/** 1 = Rough ... 5 = Great */
export type Mood = 1 | 2 | 3 | 4 | 5

export type Condition = 'normal' | 'rest' | 'sick' | 'injured'
export type BodyPart = 'arms' | 'legs' | 'back' | 'core'

/** 'standard' = body & life quests. 'mental' = self-help quests. 'penalty' = owed from a missed day. */
export type QuestKind = 'standard' | 'mental' | 'penalty'

export type Difficulty = 'easy' | 'normal' | 'hard'

/** A quest in the pool (a template). */
export interface QuestDef {
  id: string
  title: string
  detail?: string
  kind: QuestKind
  category: string // e.g. 'Training', 'Mind', 'Wellness'
  stats: StatKey[] // 1 or 2 stats this quest feeds
  xp: number
  difficulty: Difficulty
  /** Quests that use this body part are skipped when the Player is injured there. */
  bodyPart?: BodyPart
  /** Physical training. Swapped out on rest and sick days. */
  physical?: boolean
  /** Gentle enough for sick and rough days. */
  gentle?: boolean
  /** Helps with: 'anxiety' | 'anger' | 'low' (low mood / depression). */
  helps?: Array<'anxiety' | 'anger' | 'low'>
  /** Recovery quests only appear on rest or sick days. */
  recovery?: boolean
  custom?: boolean
}

/** A quest handed out on a specific day. */
export interface QuestInstance {
  uid: string
  defId: string
  title: string
  detail?: string
  kind: QuestKind
  category: string
  stats: StatKey[]
  xp: number
  done: boolean
  /** XP actually awarded (so un-checking a quest can take back exactly that much). */
  awarded: number
}

export interface DayLog {
  date: string // 'YYYY-MM-DD' in local time
  mood: Mood | null
  tags: string[]
  condition: Condition
  injuredPart?: BodyPart
  quests: QuestInstance[]
  clearBonusAwarded: number
  /** Set once the day has ended and streak / penalty rules were applied. */
  settled: boolean
}

export interface GameState {
  version: 1
  createdAt: string
  profile: Profile | null // null until Awakening is complete
  settings: Settings
  totalXp: number
  statXp: Record<StatKey, number>
  rank: Rank // highest rank earned. Never goes down.
  streak: number
  bestStreak: number
  days: Record<string, DayLog>
  customQuests: QuestDef[]
  /** Penalty quests waiting to be added to the next day. */
  pendingPenalties: QuestDef[]
  gold: number
  /** Shop item ids the Player has bought. */
  owned: string[]
  /** Reached rank S and level 100: the Ascension theme is unlocked for good. */
  ascended: boolean
  /** Last day the app was opened. Used to notice skipped days. */
  lastSeenDate: string | null
}
