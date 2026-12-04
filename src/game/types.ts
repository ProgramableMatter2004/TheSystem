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
  /** Built-in quests the Player switched off in the quest pool browser (ids). */
  hiddenQuests: string[]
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
  /** Training, body stats and sleep (round 3). */
  body: BodyState
  /** Meals, recipes, pantry and leftovers (round 3). */
  food: FoodState
  /** Loot, titles, cosmetics and real-life rewards (round 4). */
  rewards: RewardsState
  /** Encounters, dungeons, bosses, challenges, weekly goals and achievements (round 4). */
  adventure: AdventureState
  /** Habit tracker (round 5). */
  habits: HabitState
  /** Private journal (round 5). */
  journal: JournalState
  /** In-app reminders and the backup reminder (round 5). */
  reminders: RemindersState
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

// ===== Body (round 3) =====
// Weights are pounds, distances are miles, times of day are 'HH:MM' (24-hour).

export type ExerciseKind = 'strength' | 'cardio'

/** One set: weight (0 for bodyweight) and reps. */
export interface WorkoutSet {
  weight: number
  reps: number
  /** Ticked off during a workout. Missing on saved history (everything saved was done). */
  done?: boolean
}

/** One exercise inside a workout. Strength uses sets; cardio uses minutes and distance. */
export interface WorkoutEntry {
  exercise: string
  kind: ExerciseKind
  sets: WorkoutSet[]
  minutes: number
  distance: number
}

export interface Workout {
  id: string
  date: string
  name: string
  entries: WorkoutEntry[]
  /** How long the whole session took. */
  minutes: number
  /** Extra cost for this session only (day pass, class fee). Membership is counted separately. */
  cost: number
}

/** A saved workout template in the routines library. */
export interface Routine {
  id: string
  name: string
  entries: WorkoutEntry[]
  builtIn?: boolean
}

export type MeasureKey = 'chest' | 'waist' | 'hips' | 'arms' | 'thighs' | 'neck'

/** One weigh-in / measurement day. Every number is optional (0 = not measured). */
export interface BodyLog {
  date: string
  weight: number
  bodyFat: number // percent
  measures: Partial<Record<MeasureKey, number>> // inches
}

/** A progress photo. The picture itself is stored separately in the phone's photo store (IndexedDB). */
export interface ProgressPhoto {
  id: string
  date: string
  note: string
}

/** One night of sleep, filed under the morning you woke up. */
export interface SleepLog {
  date: string
  bed: string // 'HH:MM'
  wake: string // 'HH:MM'
  hours: number
}

export interface BodyState {
  workouts: Workout[]
  routines: Routine[]
  /** A workout in progress. Saved as you go so nothing is lost if the app closes at the gym. */
  active: Workout | null
  /** Monthly gym membership, for the cost-per-workout readout. */
  gymMonthly: number
  logs: BodyLog[]
  photos: ProgressPhoto[]
  /** Weight when body tracking started, for goal progress. */
  startWeight: number
  sleep: SleepLog[]
  /** Set by the one-tap "Going to bed" button. ISO time. */
  sleepStarted: string | null
  targetBed: string
  targetWake: string
  /** Keys of rewards already paid out (same idea as Money). */
  claimed: string[]
}

// ===== Food (round 3) =====

export interface Macros {
  calories: number
  protein: number
  carbs: number
  fat: number
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type FoodSource = 'home' | 'out' | 'leftover' | 'packaged'

/** One thing eaten. Macros and cost are the totals for what was eaten (already times servings). */
export interface FoodEntry extends Macros {
  id: string
  date: string
  meal: MealSlot
  name: string
  servings: number
  cost: number
  source: FoodSource
  recipeId?: string
}

/** A food saved for one-tap logging. Macros and cost are per serving. */
export interface SavedFood extends Macros {
  id: string
  name: string
  cost: number
  source: FoodSource
}

/**
 * An ingredient the Player buys. It doubles as the pantry entry: `stock` is how much is on hand.
 * Everything is counted in one unit the Player picks ('each', 'cup', '100 g', 'slice'...),
 * so there is no unit converting. Price and macros are per one unit.
 */
export interface Ingredient extends Macros {
  id: string
  name: string
  unit: string
  price: number // per unit, updated every time it's bought
  stock: number
  /** Use-by date of what's on hand. Empty = doesn't spoil soon. */
  expires: string
}

export interface RecipeItem {
  ingredientId: string
  qty: number // in the ingredient's unit
}

export interface Recipe {
  id: string
  name: string
  servings: number
  items: RecipeItem[]
  steps: string
}

/** Cooked food still in the fridge. Macros and cost are per serving. */
export interface Leftover extends Macros {
  id: string
  recipeId: string
  name: string
  servings: number
  cost: number
  cooked: string
  expires: string
}

/** One food inside a saved meal. Macros and cost are the totals for that food (already times servings). */
export interface MealItem extends Macros {
  name: string
  servings: number
  cost: number
  source: FoodSource
}

/** A meal the Player saved ("My usual breakfast"): several foods logged with one tap. */
export interface CustomMeal {
  id: string
  name: string
  items: MealItem[]
}

export interface FoodState {
  entries: FoodEntry[]
  saved: SavedFood[]
  /** Saved meals for one-tap logging (round 5). */
  meals: CustomMeal[]
  ingredients: Ingredient[]
  recipes: Recipe[]
  leftovers: Leftover[]
  /** Days leftovers keep in the fridge. */
  leftoverDays: number
  claimed: string[]
}

// ===== Rewards (round 4) =====

/** Loot items. They drop from cleared days, streaks and level-ups, and the Shop sells them too. */
export type LootId = 'streak-shield' | 'double-xp' | 'cheat-meal'

export interface LootDrop {
  date: string
  id: LootId
  /** Why it dropped, e.g. 'Daily clear' or 'Level 10'. */
  source: string
}

/** What the Player has switched on. Ids point into data/cosmetics.ts. */
export interface Equipped {
  /** 'auto' = System Blue, or Ascension once earned. */
  theme: string
  aura: string
  frame: string
  badge: string
  levelFx: string
  /** Play the level-up sound. */
  sound: boolean
}

/** What a real-life reward waits for. */
export type MilestoneKind = 'level' | 'streak' | 'rank' | 'stat' | 'savings'

/** A treat the Player sets for themselves ("new headphones at level 20"). Paying for it logs spending in the budget. */
export interface RealReward {
  id: string
  name: string
  cost: number
  kind: MilestoneKind
  /** Level, streak days or stat level to reach. Rank uses `rank`, savings uses `goalId`. */
  target: number
  stat?: StatKey
  rank?: Rank
  goalId?: string
  unlockedOn: string | null
  claimedOn: string | null
  /** The budget entry logged when it was claimed. */
  expenseId?: string
}

/** A short pop-up message: loot found, title earned, reward unlocked. */
export interface Notice {
  id: string
  kind: 'loot' | 'title' | 'reward' | 'theme' | 'achievement' | 'event'
  title: string
  detail: string
}

export interface RewardsState {
  loot: Record<LootId, number>
  /** The day a Double XP Scroll is active. */
  doubleXpDate: string | null
  /** Days a Cheat Meal Pass was used. */
  cheatMealDates: string[]
  /** Days a Streak Shield saved the streak. */
  shieldDates: string[]
  /** Recent loot, newest first (kept short). */
  drops: LootDrop[]
  /** Titles earned (ids from data/titles.ts). */
  titles: string[]
  activeTitle: string | null
  equipped: Equipped
  real: RealReward[]
  notices: Notice[]
  /** Keys of rewards already paid out, so nothing drops twice. */
  claimed: string[]
}

// ===== Adventure (round 4, part 2) =====

/** A random encounter the Player answered. Ones that were ignored just expire. */
export interface EncounterLog {
  date: string
  defId: string
  status: 'done' | 'skipped'
}

/** A 3 to 5 day dungeon run. Each day has one requirement (see data/adventure.ts). */
export interface DungeonRun {
  id: string
  defId: string
  start: string
  status: 'active' | 'cleared' | 'failed'
  end?: string
}

/** A big challenge (30-day no junk food, 75-day discipline run, a book a month). */
export interface ChallengeRun {
  id: string
  defId: string
  start: string
  status: 'active' | 'done' | 'failed'
  /** Days (or months, for the book challenge) the Player marked as done by hand. */
  ticks: string[]
  end?: string
}

/** Totals at the start of a week or month, to work out what was earned since. */
export interface Snapshot {
  totalXp: number
  statXp: Record<StatKey, number>
  gold: number
}

export type WeeklyGoalKind = 'clears' | 'xp' | 'workouts' | 'checkins' | 'sleep'

export interface WeeklyGoal {
  kind: WeeklyGoalKind
  target: number
  result?: 'won' | 'missed'
}

export interface AdventureState {
  encounters: EncounterLog[]
  dungeons: DungeonRun[]
  challenges: ChallengeRun[]
  /** Week start (Monday, 'YYYY-MM-DD') -> totals when that week was first seen. */
  weekSnaps: Record<string, Snapshot>
  /** Month ('YYYY-MM') -> totals when that month was first seen. Boss damage counts from here. */
  monthSnaps: Record<string, Snapshot>
  /** Week start -> the goal the Player set for that week. */
  goals: Record<string, WeeklyGoal>
  /** Month -> how that month's boss battle ended. */
  bosses: Record<string, 'defeated' | 'escaped'>
  /** Achievement id -> the day it was earned. */
  achievements: Record<string, string>
  claimed: string[]
}

// ===== Habits, journal and reminders (round 5) =====

/** 'build' = a habit to do ("Floss"). 'quit' = a habit to stay away from ("No vaping"): tick it when you stayed clean. */
export type HabitKind = 'build' | 'quit'

export interface Habit {
  id: string
  name: string
  kind: HabitKind
  /** The stat ticking it feeds. */
  stat: StatKey
  /** Days of the week it's scheduled, 0 = Sunday ... 6 = Saturday. All seven = every day. */
  days: number[]
  created: string
  /** Archived habits keep their history but leave the daily list. */
  archived: boolean
}

export interface HabitState {
  list: Habit[]
  /** Date -> ids of habits ticked that day. */
  log: Record<string, string[]>
  /** Keys of rewards already paid out. */
  claimed: string[]
}

export interface JournalEntry {
  id: string
  date: string
  /** When it was written (ISO time). */
  at: string
  text: string
  mood: Mood | null
  /** The prompt it answers, if one was used. */
  prompt?: string
}

export interface JournalState {
  entries: JournalEntry[]
  claimed: string[]
}

/** A reminder the Player sets ("Take vitamins, 8:00, every day"). */
export interface Reminder {
  id: string
  title: string
  time: string // 'HH:MM'
  /** 0 = Sunday ... 6 = Saturday. */
  days: number[]
  on: boolean
}

/** The reminders the System makes by itself. Each can be switched off. */
export type BuiltInReminder = 'quests' | 'habits' | 'bedtime' | 'bills' | 'backup' | 'journal'

export interface RemindersState {
  list: Reminder[]
  builtIn: Record<BuiltInReminder, boolean>
  /** Reminder id -> the day it was dismissed (it comes back on its next day). */
  dismissed: Record<string, string>
  /** Last day a backup file was saved. */
  lastBackup: string | null
  /** Nudge to back up after this many days. */
  backupEvery: number
}
