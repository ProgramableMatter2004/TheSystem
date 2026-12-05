// Content for the variety systems: random encounters, weekly events, monthly bosses, dungeons,
// big challenges, seasons and achievements. Edit freely: the rules in game/adventure.ts read these lists.
// Every name here is original.
import type { GameState, StatKey } from '../game/types'
import { isCleared } from '../game/daily'
import { cardioMinutes, hasStrength, sleepRange } from '../game/body'
import { levelFromXp } from '../game/progression'

// ----- Random encounters (up to 15 a month, skippable) -----

export interface EncounterDef {
  id: string
  title: string
  detail: string
  stats: StatKey[]
  xp: number
}

export const ENCOUNTERS: EncounterDef[] = [
  { id: 'phone-away', title: 'Put your phone in another room for 30 minutes', detail: 'Set a timer on something else if you need one.', stats: ['DIS', 'SPR'], xp: 20 },
  { id: 'text-someone', title: 'Text someone you haven’t talked to in a while', detail: 'Just "thinking of you" counts.', stats: ['CHA'], xp: 15 },
  { id: 'slow-breaths', title: 'Take 10 slow breaths', detail: 'Breathe out longer than you breathe in.', stats: ['SPR'], xp: 10 },
  { id: 'worry-step', title: 'Write down one worry and one small step', detail: 'The step can be tiny. Writing it is the point.', stats: ['SPR', 'INT'], xp: 15 },
  { id: 'walk-it-off', title: 'Walk for 5 minutes', detail: 'Angry or restless? Walking burns it down.', stats: ['END', 'SPR'], xp: 15 },
  { id: 'read-first', title: 'Read 5 pages before you scroll', detail: 'Any book, any 5 pages.', stats: ['INT', 'DIS'], xp: 15 },
  { id: 'grounding', title: 'Name 3 things you can see, hear and feel', detail: 'A quick way back into the room.', stats: ['SPR'], xp: 10 },
  { id: 'compliment', title: 'Compliment a coworker', detail: 'Specific beats general: name what they did well.', stats: ['CHA'], xp: 15 },
  { id: 'tidy-surface', title: 'Tidy one surface', detail: 'A desk, a counter, a nightstand.', stats: ['DIS'], xp: 10 },
  { id: 'step-outside', title: 'Step outside for 2 minutes', detail: 'Look at the sky. That’s the whole quest.', stats: ['SPR', 'VIT'], xp: 10 },
  { id: 'future-note', title: 'Write a note to your future self', detail: 'One line about today that you want to remember.', stats: ['INT', 'SPR'], xp: 15 },
  { id: 'look-up', title: 'Look up something you’ve always wondered about', detail: 'Read about it for 5 minutes.', stats: ['INT'], xp: 15 },
]

// ----- Weekly events: one stat gets +25% XP all week, with a bonus target -----

export interface WeeklyEventDef {
  id: string
  name: string
  detail: string
  stat: StatKey
  /** Earn this much XP in the stat this week for the event bonus. */
  goal: number
}

export const EVENT_BOOST_PCT = 25

export const WEEKLY_EVENTS: WeeklyEventDef[] = [
  { id: 'iron-week', name: 'Iron Week', detail: 'The forge is hot. Strength training pays more.', stat: 'STR', goal: 150 },
  { id: 'long-road', name: 'Marathon Moon', detail: 'Every step counts extra this week.', stat: 'END', goal: 120 },
  { id: 'clean-fuel', name: 'Clean Fuel Week', detail: 'Food, water and sleep are worth more.', stat: 'VIT', goal: 150 },
  { id: 'library', name: 'Library Week', detail: 'Reading and learning pay more.', stat: 'INT', goal: 100 },
  { id: 'calm-tide', name: 'Calm Tide', detail: 'Rest, breathe, reflect. Spirit grows faster.', stat: 'SPR', goal: 120 },
  { id: 'open-gates', name: 'Open Gates', detail: 'Reach out. Charisma pays more.', stat: 'CHA', goal: 80 },
  { id: 'iron-will', name: 'Iron Will Week', detail: 'Keep your word to yourself. Discipline pays more.', stat: 'DIS', goal: 150 },
  { id: 'market', name: 'Market Week', detail: 'Every dollar tracked is worth more.', stat: 'WLT', goal: 100 },
]

// ----- Monthly boss battles: XP earned this month is damage, the weak stat hits twice as hard -----

export interface BossDef {
  id: string
  name: string
  detail: string
  weak: StatKey
  hp: number
}

export const BOSSES: BossDef[] = [
  { id: 'sloth', name: 'The Couch Colossus', detail: 'A mountain of comfort that wants you to sit down forever.', weak: 'END', hp: 2600 },
  { id: 'hydra', name: 'The Interest Hydra', detail: 'Cut one bill and two more grow. Starve it with a budget.', weak: 'WLT', hp: 2600 },
  { id: 'static', name: 'The Static Wraith', detail: 'A buzz of worry that fills every quiet moment.', weak: 'SPR', hp: 2600 },
  { id: 'golem', name: 'The Junk Golem', detail: 'Built from wrappers and late-night snacks.', weak: 'VIT', hp: 2600 },
  { id: 'scroll', name: 'The Endless Scroll', detail: 'A serpent of feeds with no bottom.', weak: 'DIS', hp: 2800 },
  { id: 'fog', name: 'The Fog Sage', detail: 'Makes every new idea feel too hard to start.', weak: 'INT', hp: 2600 },
  { id: 'tower', name: 'The Silent Tower', detail: 'Walls that grow when you stop talking to people.', weak: 'CHA', hp: 2400 },
  { id: 'rust', name: 'The Rust Titan', detail: 'Its armor thickens every day your muscles rest too long.', weak: 'STR', hp: 2600 },
]

// ----- Dungeons: 3 to 5 days, one requirement every day, miss a day and it collapses -----

export interface DungeonDef {
  id: string
  name: string
  days: number
  rule: string
  /** Did the Player meet the rule on this day? */
  check: (s: GameState, date: string) => boolean
  /** Clear reward. */
  xp: number
  stats: StatKey[]
  gold: number
}

export const DUNGEONS: DungeonDef[] = [
  {
    id: 'iron-crypt', name: 'Iron Crypt', days: 3, rule: 'Log a strength workout every day.', xp: 120, stats: ['STR'], gold: 150,
    check: (s, d) => s.body.workouts.some((w) => w.date === d && hasStrength(w)),
  },
  {
    id: 'ember-trail', name: 'Ember Trail', days: 4, rule: 'Log cardio every day.', xp: 140, stats: ['END'], gold: 180,
    check: (s, d) => s.body.workouts.some((w) => w.date === d && cardioMinutes(w) > 0),
  },
  {
    id: 'protein-mines', name: 'Protein Mines', days: 3, rule: 'Hit your protein target every day.', xp: 120, stats: ['VIT', 'STR'], gold: 150,
    check: (s, d) => s.food.claimed.includes(`protein:${d}`),
  },
  {
    id: 'sleep-sanctum', name: 'Sleep Sanctum', days: 4, rule: 'Log a night inside your healthy sleep range every day.', xp: 140, stats: ['VIT', 'DIS'], gold: 180,
    check: (s, d) => s.body.sleep.some((x) => x.date === d && x.hours >= sleepRange(s.profile?.age ?? 30).low),
  },
  {
    id: 'quiet-halls', name: 'Quiet Halls', days: 5, rule: 'Finish every Mind quest every day.', xp: 180, stats: ['SPR'], gold: 220,
    check: (s, d) => {
      const day = s.days[d]
      const mental = day?.quests.filter((q) => q.kind === 'mental') ?? []
      return mental.length > 0 && mental.every((q) => q.done)
    },
  },
  {
    id: 'ledger-vault', name: 'Ledger Vault', days: 4, rule: 'Check in and log no spending on Fun or Eating out.', xp: 140, stats: ['WLT', 'DIS'], gold: 180,
    check: (s, d) => !!s.days[d] && !s.money.expenses.some((e) => e.date === d && (e.categoryId === 'fun' || e.categoryId === 'eating-out')),
  },
  {
    id: 'clockwork-spire', name: 'Clockwork Spire', days: 5, rule: 'Clear every daily quest every day.', xp: 220, stats: ['DIS'], gold: 260,
    check: (s, d) => !!s.days[d] && isCleared(s.days[d]),
  },
]

// ----- Big challenges -----

export interface ChallengeDef {
  id: string
  name: string
  detail: string
  /** Days to finish, or books for the book challenge. */
  length: number
  unit: 'day' | 'book'
  xp: number
  stats: StatKey[]
  gold: number
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'no-junk-30', name: '30 Days Clean', length: 30, unit: 'day', xp: 400, stats: ['VIT', 'DIS'], gold: 500,
    detail: 'No junk food for 30 days. Mark each clean day (a done "No junk food" quest counts, and so does a Cheat Meal Pass). Miss a day and the run ends.',
  },
  {
    id: 'discipline-75', name: 'The 75-Day Run', length: 75, unit: 'day', xp: 1000, stats: ['DIS'], gold: 1500,
    detail: 'Clear every daily quest for 75 days straight. Sick days pause it, they don’t end it.',
  },
  {
    id: 'book-month', name: 'A Book a Month', length: 12, unit: 'book', xp: 600, stats: ['INT'], gold: 800,
    detail: 'Finish one book every calendar month for a year. Each book pays 40 INT XP. A month with no book ends the run.',
  },
]

/** XP paid for each book in the book challenge. */
export const BOOK_XP = 40

// ----- Seasons -----

export interface SeasonDef {
  id: string
  name: string
  detail: string
  /** Stats that get +10% XP this season. */
  boost: StatKey[]
}

export const SEASON_BOOST_PCT = 10
/** Clear this many days in one season for the season trophy. */
export const SEASON_CLEARS = 30

export const SEASONS: Record<'bulk' | 'shred' | 'bloom' | 'harvest', SeasonDef> = {
  bulk: { id: 'bulk', name: 'Bulk Season', detail: 'Winter and the holidays: budget hard, eat to gain, lift heavy. Raise your calorie target in settings (the gear) if you’re bulking.', boost: ['STR', 'VIT'] },
  bloom: { id: 'bloom', name: 'Bloom Season', detail: 'Spring: a fresh start. Build habits and reach out to people.', boost: ['SPR', 'CHA'] },
  shred: { id: 'shred', name: 'Shred Season', detail: 'Summer: cut, sweat, stay sharp. Lower your calorie target if you’re cutting.', boost: ['END', 'DIS'] },
  harvest: { id: 'harvest', name: 'Harvest Season', detail: 'Fall: learn, save, and store up for winter.', boost: ['INT', 'WLT'] },
}

// ----- Achievements (some hidden until earned) -----

export interface AchievementDef {
  id: string
  name: string
  how: string
  hidden?: boolean
  check: (s: GameState) => boolean
}

const count = (s: GameState, pick: (d: GameState['days'][string]) => boolean) => Object.values(s.days).filter(pick).length
const doneRuns = <T extends { status: string }>(list: T[], status: string) => list.filter((x) => x.status === status).length

export const ACHIEVEMENT_GOLD = 50

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-clear', name: 'First Clear', how: 'Clear every quest in a day', check: (s) => count(s, isCleared) >= 1 },
  { id: 'ten-clears', name: 'Habit Forming', how: 'Clear 10 days', check: (s) => count(s, isCleared) >= 10 },
  { id: 'fifty-clears', name: 'Second Nature', how: 'Clear 50 days', check: (s) => count(s, isCleared) >= 50 },
  { id: 'week-streak', name: 'Seven in a Row', how: 'A 7-day streak', check: (s) => s.bestStreak >= 7 },
  { id: 'month-streak', name: 'Thirty Strong', how: 'A 30-day streak', check: (s) => s.bestStreak >= 30 },
  { id: 'level-10', name: 'Double Digits', how: 'Reach level 10', check: (s) => levelFromXp(s.totalXp).level >= 10 },
  { id: 'first-boss', name: 'Boss Breaker', how: 'Defeat a monthly boss', check: (s) => Object.values(s.adventure.bosses).includes('defeated') },
  { id: 'first-dungeon', name: 'Delver', how: 'Clear a dungeon', check: (s) => doneRuns(s.adventure.dungeons, 'cleared') >= 1 },
  { id: 'five-dungeons', name: 'Deep Delver', how: 'Clear 5 dungeons', check: (s) => doneRuns(s.adventure.dungeons, 'cleared') >= 5 },
  { id: 'encounters-10', name: 'Wanderer', how: 'Complete 10 random encounters', check: (s) => s.adventure.encounters.filter((e) => e.status === 'done').length >= 10 },
  { id: 'challenge-done', name: 'Challenger', how: 'Finish a big challenge', check: (s) => doneRuns(s.adventure.challenges, 'done') >= 1 },
  { id: 'goal-week', name: 'On Target', how: 'Hit a weekly goal', check: (s) => Object.values(s.adventure.goals).some((g) => g.result === 'won') },
  { id: 'all-stats-5', name: 'Well Rounded', how: 'Every stat at level 5', check: (s) => Object.values(s.statXp).every((xp) => xp >= 80) },
  // Hidden
  { id: 'rough-clear', name: 'Through the Storm', how: 'Clear every quest on a Rough day', hidden: true, check: (s) => count(s, (d) => d.mood === 1 && isCleared(d)) >= 1 },
  { id: 'shielded', name: 'Saved by the Shield', how: 'Have a Streak Shield save your streak', hidden: true, check: (s) => s.rewards.shieldDates.length >= 1 },
  { id: 'treat', name: 'Earned It', how: 'Claim a real-life reward', hidden: true, check: (s) => s.rewards.real.some((r) => r.claimedOn) },
  { id: 'kind-soul', name: 'Kind Soul', how: 'Complete the "compliment a coworker" encounter', hidden: true, check: (s) => s.adventure.encounters.some((e) => e.defId === 'compliment' && e.status === 'done') },
  { id: 'collector', name: 'Collector', how: 'Own 6 cosmetics', hidden: true, check: (s) => s.owned.filter((id) => id !== 'body-scan').length >= 6 },
  { id: 'comeback', name: 'Comeback', how: 'Clear a day that had a penalty task', hidden: true, check: (s) => count(s, (d) => isCleared(d) && d.quests.some((q) => q.kind === 'penalty')) >= 1 },
  { id: 'title-hoard', name: 'Many Names', how: 'Earn 10 titles', hidden: true, check: (s) => s.rewards.titles.length >= 10 },
]
