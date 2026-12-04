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
  /** Everything in the Money tab (round 2). */
  money: MoneyState
}

// ===== Money (round 2) =====
// All amounts are plain dollars (numbers). All dates are 'YYYY-MM-DD', months are 'YYYY-MM'.

export type FilingStatus = 'single' | 'married' | 'head'

/** Paycheck and tax setup. Wage, hours, schedule and state live in the Profile. */
export interface PaySettings {
  filingStatus: FilingStatus
  /** State withholding exemptions/allowances (Michigan MI-W4 line 6). Usually 1 for yourself. */
  stateAllowances: number
  /** Used for states the app has no tax table for yet. Percent, e.g. 4.5. */
  customStatePct: number
  /** City income tax, percent of gross (e.g. Detroit 2.4, Grand Rapids 1.5). 0 if none. */
  localTaxPct: number
  /** Pre-tax money taken out of each check. */
  retirementPerCheck: number // 401(k) / 403(b): lowers income tax, not Social Security/Medicare
  insurancePerCheck: number // health/dental/vision (section 125): lowers income tax and Social Security/Medicare
  /** After-tax money taken out of each check (union dues, Roth 401k, etc.). */
  afterTaxPerCheck: number
  /** Overtime rule: hours past this in one work week pay overtime. */
  overtimeAfter: number
  overtimeRate: number // 1.5 = time and a half
  /** 0 = Sunday ... 6 = Saturday. The day a work week starts for overtime. */
  weekStartsOn: number
  /** Weekly/biweekly: the first day of any one pay period. Used to line up every period. */
  periodAnchor: string
  /** Days between the end of a pay period and payday. */
  payLagDays: number
  /** The Player has confirmed their pay dates at least once. */
  datesConfirmed: boolean
}

/** One shift or day of work. Future dates are scheduled shifts. */
export interface Shift {
  id: string
  date: string
  hours: number
}

export interface BudgetCategory {
  id: string
  name: string
  /** Monthly spending limit. 0 = no limit, just track it. */
  limit: number
}

export interface Expense {
  id: string
  date: string
  amount: number
  categoryId: string
  note: string
  /** Set when the expense was made by paying a bill. */
  billId?: string
}

/** Money coming in besides the paycheck estimate (tips, side work, gifts, refunds). */
export interface ExtraIncome {
  id: string
  date: string
  amount: number
  note: string
}

export interface Bill {
  id: string
  name: string
  amount: number
  /** Day of the month it is due, 1 to 31 (31 means the last day in short months). */
  dueDay: number
  /** Months paid: 'YYYY-MM' -> the id of the expense that was logged for it. */
  paid: Record<string, string>
}

export interface MoneyMove {
  date: string
  amount: number // positive = added/paid, negative = taken out
}

export interface SavingsGoal {
  id: string
  name: string
  target: number
  saved: number
  history: MoneyMove[]
}

export interface Debt {
  id: string
  name: string
  startBalance: number
  balance: number
  apr: number // yearly interest rate, percent
  minPayment: number // monthly minimum
  history: MoneyMove[]
}

export interface MoneyState {
  pay: PaySettings
  shifts: Shift[]
  categories: BudgetCategory[]
  expenses: Expense[]
  income: ExtraIncome[]
  bills: Bill[]
  goals: SavingsGoal[]
  debts: Debt[]
  /** Extra amount per month the Player wants to throw at debt (for payoff plans). */
  debtExtra: number
  debtStrategy: 'avalanche' | 'snowball'
  /** Keys of WLT rewards already paid out, so nothing can be farmed twice. */
  claimed: string[]
}
