// The built-in quest pool. Add, edit or remove quests freely: the daily picker reads this list.
// Fields are explained in game/types.ts (QuestDef).
import type { QuestDef } from '../game/types'

const q = (d: QuestDef) => d

/** Body & life quests. */
export const STANDARD_QUESTS: QuestDef[] = [
  // Training: STR
  q({ id: 'pushups-30', title: '30 push-ups', detail: 'Any number of sets. Knees are fine.', kind: 'standard', category: 'Training', stats: ['STR'], xp: 20, difficulty: 'normal', bodyPart: 'arms', physical: true }),
  q({ id: 'pushups-75', title: '75 push-ups', detail: 'Break them up however you like.', kind: 'standard', category: 'Training', stats: ['STR', 'DIS'], xp: 35, difficulty: 'hard', bodyPart: 'arms', physical: true }),
  q({ id: 'squats-50', title: '50 bodyweight squats', kind: 'standard', category: 'Training', stats: ['STR', 'END'], xp: 20, difficulty: 'normal', bodyPart: 'legs', physical: true }),
  q({ id: 'lift-session', title: 'Complete a lifting session', detail: 'Any routine, any length over 30 minutes.', kind: 'standard', category: 'Training', stats: ['STR'], xp: 40, difficulty: 'hard', physical: true }),
  q({ id: 'plank-2', title: 'Hold a plank, 2 minutes total', kind: 'standard', category: 'Training', stats: ['STR', 'DIS'], xp: 20, difficulty: 'normal', bodyPart: 'core', physical: true }),
  q({ id: 'pullups-15', title: '15 pull-ups or 30 rows', kind: 'standard', category: 'Training', stats: ['STR'], xp: 25, difficulty: 'hard', bodyPart: 'back', physical: true }),
  q({ id: 'core-10', title: '10-minute core circuit', kind: 'standard', category: 'Training', stats: ['STR', 'END'], xp: 20, difficulty: 'normal', bodyPart: 'core', physical: true }),

  // Cardio: END
  q({ id: 'walk-20', title: '20-minute walk', kind: 'standard', category: 'Cardio', stats: ['END'], xp: 15, difficulty: 'easy', bodyPart: 'legs', physical: true, gentle: true }),
  q({ id: 'cardio-30', title: '30 minutes of cardio', detail: 'Run, bike, row, swim, anything that gets your heart up.', kind: 'standard', category: 'Cardio', stats: ['END'], xp: 30, difficulty: 'normal', bodyPart: 'legs', physical: true }),
  q({ id: 'run-5k', title: 'Run or jog 5 km (3.1 mi)', kind: 'standard', category: 'Cardio', stats: ['END', 'DIS'], xp: 40, difficulty: 'hard', bodyPart: 'legs', physical: true }),
  q({ id: 'steps-8k', title: 'Hit 8,000 steps', kind: 'standard', category: 'Cardio', stats: ['END'], xp: 20, difficulty: 'normal', bodyPart: 'legs', physical: true }),
  q({ id: 'stairs-10', title: 'Take the stairs for 10 minutes', kind: 'standard', category: 'Cardio', stats: ['END', 'STR'], xp: 25, difficulty: 'hard', bodyPart: 'legs', physical: true }),

  // Fuel & recovery: VIT
  q({ id: 'water', title: 'Drink 8 glasses of water', kind: 'standard', category: 'Fuel', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true }),
  q({ id: 'protein', title: 'Hit your protein target', kind: 'standard', category: 'Fuel', stats: ['VIT', 'STR'], xp: 25, difficulty: 'normal' }),
  q({ id: 'macros', title: 'Stay within your calorie target', kind: 'standard', category: 'Fuel', stats: ['VIT', 'DIS'], xp: 25, difficulty: 'normal' }),
  q({ id: 'veggies', title: 'Eat 3 servings of vegetables', kind: 'standard', category: 'Fuel', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true }),
  q({ id: 'bed-on-time', title: 'In bed by your target bedtime', kind: 'standard', category: 'Sleep', stats: ['VIT', 'DIS'], xp: 20, difficulty: 'normal', gentle: true }),
  q({ id: 'stretch-10', title: 'Stretch for 10 minutes', kind: 'standard', category: 'Recovery', stats: ['VIT', 'END'], xp: 15, difficulty: 'easy', gentle: true }),
  q({ id: 'log-meals', title: 'Write down everything you eat today', kind: 'standard', category: 'Fuel', stats: ['VIT', 'DIS'], xp: 15, difficulty: 'easy' }),

  // Discipline: DIS
  q({ id: 'wake-on-time', title: 'Get up at your set wake time', detail: 'No snooze.', kind: 'standard', category: 'Discipline', stats: ['DIS'], xp: 20, difficulty: 'normal' }),
  q({ id: 'no-junk', title: 'No junk food today', kind: 'standard', category: 'Discipline', stats: ['DIS', 'VIT'], xp: 25, difficulty: 'normal' }),
  q({ id: 'no-phone-morning', title: 'No phone for the first 30 minutes awake', kind: 'standard', category: 'Discipline', stats: ['DIS', 'SPR'], xp: 20, difficulty: 'normal' }),
  q({ id: 'no-soda', title: 'No soda or energy drinks', kind: 'standard', category: 'Discipline', stats: ['DIS', 'VIT'], xp: 20, difficulty: 'normal' }),
  q({ id: 'make-bed', title: 'Make your bed', kind: 'standard', category: 'Discipline', stats: ['DIS'], xp: 10, difficulty: 'easy', gentle: true }),
  q({ id: 'screen-cap', title: 'Under 2 hours of social media', kind: 'standard', category: 'Discipline', stats: ['DIS', 'INT'], xp: 25, difficulty: 'hard' }),
  q({ id: 'cold-shower', title: 'End your shower with 60 seconds of cold', kind: 'standard', category: 'Discipline', stats: ['DIS', 'VIT'], xp: 20, difficulty: 'hard' }),

  // Money: WLT
  q({ id: 'log-spend', title: 'Write down every dollar you spend today', kind: 'standard', category: 'Money', stats: ['WLT', 'DIS'], xp: 20, difficulty: 'easy', gentle: true }),
  q({ id: 'no-spend', title: 'No-spend day', detail: 'Bills and groceries you planned are fine.', kind: 'standard', category: 'Money', stats: ['WLT', 'DIS'], xp: 30, difficulty: 'hard' }),
  q({ id: 'cook-home', title: 'Cook a meal at home instead of eating out', kind: 'standard', category: 'Money', stats: ['WLT', 'VIT'], xp: 25, difficulty: 'normal' }),
  q({ id: 'pack-lunch', title: 'Pack your lunch', kind: 'standard', category: 'Money', stats: ['WLT'], xp: 15, difficulty: 'easy' }),
  q({ id: 'save-5', title: 'Move $5 or more into savings', kind: 'standard', category: 'Money', stats: ['WLT'], xp: 20, difficulty: 'normal' }),
  q({ id: 'review-subs', title: 'Review your subscriptions and cancel one you don\'t use', kind: 'standard', category: 'Money', stats: ['WLT', 'INT'], xp: 25, difficulty: 'normal' }),

  // Learning: INT
  q({ id: 'read-10', title: 'Read 10 pages', kind: 'standard', category: 'Learning', stats: ['INT'], xp: 15, difficulty: 'easy', gentle: true }),
  q({ id: 'learn-20', title: 'Practice a skill for 20 minutes', detail: 'Coding, design, an instrument, a language.', kind: 'standard', category: 'Learning', stats: ['INT', 'DIS'], xp: 25, difficulty: 'normal' }),
  q({ id: 'read-30', title: 'Read for 30 minutes', kind: 'standard', category: 'Learning', stats: ['INT'], xp: 25, difficulty: 'hard' }),
]

/** Added to the list the morning after a short night (see game/daily.ts). */
export const SLEEP_EARLY_QUEST: QuestDef = q({ id: 'sleep-early', title: 'Lights out 30 minutes earlier tonight', detail: 'You slept short last night. The System prescribes rest.', kind: 'standard', category: 'Sleep', stats: ['VIT', 'DIS'], xp: 20, difficulty: 'easy', gentle: true })

/** Mental / self-help quests: Mind, Discipline, Wellness, Social, Growth. */
export const MENTAL_QUESTS: QuestDef[] = [
  // Mind
  q({ id: 'breathe-box', title: 'Box breathing, 4 rounds', detail: 'In 4, hold 4, out 4, hold 4.', kind: 'mental', category: 'Mind', stats: ['SPR'], xp: 10, difficulty: 'easy', gentle: true, helps: ['anxiety', 'anger'] }),
  q({ id: 'meditate-5', title: 'Meditate for 5 minutes', kind: 'mental', category: 'Mind', stats: ['SPR'], xp: 15, difficulty: 'easy', gentle: true, helps: ['anxiety', 'low'] }),
  q({ id: 'meditate-15', title: 'Meditate for 15 minutes', kind: 'mental', category: 'Mind', stats: ['SPR', 'DIS'], xp: 25, difficulty: 'hard', helps: ['anxiety'] }),
  q({ id: 'grounding', title: '5-4-3-2-1 grounding', detail: 'Name 5 things you see, 4 you hear, 3 you can touch, 2 you smell, 1 you taste.', kind: 'mental', category: 'Mind', stats: ['SPR'], xp: 10, difficulty: 'easy', gentle: true, helps: ['anxiety'] }),
  q({ id: 'worry-step', title: 'Write down one worry and one small step', kind: 'mental', category: 'Mind', stats: ['SPR', 'INT'], xp: 15, difficulty: 'easy', gentle: true, helps: ['anxiety'] }),
  q({ id: 'thought-check', title: 'Catch one harsh thought and rewrite it fairly', detail: 'What would you tell a friend who thought this?', kind: 'mental', category: 'Mind', stats: ['SPR', 'INT'], xp: 20, difficulty: 'normal', helps: ['low', 'anxiety'] }),

  // Discipline (mental)
  q({ id: 'phone-away-30', title: 'Phone in another room for 30 minutes', kind: 'mental', category: 'Discipline', stats: ['DIS', 'SPR'], xp: 15, difficulty: 'normal', helps: ['anxiety'] }),
  q({ id: 'one-thing', title: 'Finish one task you\'ve been putting off', kind: 'mental', category: 'Discipline', stats: ['DIS'], xp: 20, difficulty: 'normal', helps: ['low'] }),
  q({ id: 'pause-before', title: 'Pause 10 seconds before reacting to something annoying', kind: 'mental', category: 'Discipline', stats: ['DIS', 'CHA'], xp: 15, difficulty: 'normal', helps: ['anger'] }),
  q({ id: 'plan-tomorrow', title: 'Write tomorrow\'s top 3 before bed', kind: 'mental', category: 'Discipline', stats: ['DIS', 'INT'], xp: 15, difficulty: 'easy', gentle: true }),

  // Wellness
  q({ id: 'outside-10', title: 'Spend 10 minutes outside', kind: 'mental', category: 'Wellness', stats: ['SPR', 'VIT'], xp: 15, difficulty: 'easy', gentle: true, helps: ['low', 'anxiety'] }),
  q({ id: 'walk-it-off', title: 'Walk for 5 minutes when you feel angry', detail: 'If nothing sets you off today, take the walk anyway.', kind: 'mental', category: 'Wellness', stats: ['SPR', 'END'], xp: 15, difficulty: 'easy', gentle: true, helps: ['anger'] }),
  q({ id: 'tidy-surface', title: 'Tidy one surface', kind: 'mental', category: 'Wellness', stats: ['DIS', 'SPR'], xp: 10, difficulty: 'easy', gentle: true, helps: ['low'] }),
  q({ id: 'music-calm', title: 'Listen to one album or playlist with no screen', kind: 'mental', category: 'Wellness', stats: ['SPR'], xp: 10, difficulty: 'easy', gentle: true, helps: ['anxiety', 'anger'] }),
  q({ id: 'shower-reset', title: 'Shower and put on fresh clothes', kind: 'mental', category: 'Wellness', stats: ['VIT', 'SPR'], xp: 10, difficulty: 'easy', gentle: true, helps: ['low'] }),
  q({ id: 'vent-page', title: 'Write out what made you angry, then close the page', kind: 'mental', category: 'Wellness', stats: ['SPR'], xp: 15, difficulty: 'easy', gentle: true, helps: ['anger'] }),

  // Social
  q({ id: 'text-someone', title: 'Text someone you haven\'t talked to in a while', kind: 'mental', category: 'Social', stats: ['CHA'], xp: 15, difficulty: 'easy', gentle: true, helps: ['low'] }),
  q({ id: 'compliment', title: 'Give someone a genuine compliment', kind: 'mental', category: 'Social', stats: ['CHA'], xp: 15, difficulty: 'easy', helps: ['low', 'anger'] }),
  q({ id: 'kind-act', title: 'Do one kind thing without being asked', kind: 'mental', category: 'Social', stats: ['CHA', 'SPR'], xp: 20, difficulty: 'normal', helps: ['low'] }),
  q({ id: 'call-family', title: 'Call a friend or family member', kind: 'mental', category: 'Social', stats: ['CHA'], xp: 20, difficulty: 'normal', helps: ['low'] }),
  q({ id: 'thank-you', title: 'Thank someone for something specific', kind: 'mental', category: 'Social', stats: ['CHA', 'SPR'], xp: 15, difficulty: 'easy', gentle: true }),
  q({ id: 'make-plans', title: 'Make plans to see someone in person', kind: 'mental', category: 'Social', stats: ['CHA'], xp: 25, difficulty: 'hard', helps: ['low'] }),

  // Growth
  q({ id: 'gratitude-3', title: 'Write 3 things you\'re grateful for', kind: 'mental', category: 'Growth', stats: ['SPR'], xp: 15, difficulty: 'easy', gentle: true, helps: ['low'] }),
  q({ id: 'journal-10', title: 'Journal for 10 minutes', kind: 'mental', category: 'Growth', stats: ['INT', 'SPR'], xp: 20, difficulty: 'normal', helps: ['anxiety', 'anger', 'low'] }),
  q({ id: 'future-note', title: 'Write a short note to future you', kind: 'mental', category: 'Growth', stats: ['SPR', 'INT'], xp: 15, difficulty: 'easy', gentle: true, helps: ['low'] }),
  q({ id: 'learn-new', title: 'Look up something you\'ve always wondered about', kind: 'mental', category: 'Growth', stats: ['INT'], xp: 10, difficulty: 'easy', gentle: true }),
  q({ id: 'win-log', title: 'Write down one win from today, however small', kind: 'mental', category: 'Growth', stats: ['SPR', 'DIS'], xp: 10, difficulty: 'easy', gentle: true, helps: ['low'] }),
  q({ id: 'hard-convo', title: 'Have the conversation you\'ve been avoiding', kind: 'mental', category: 'Growth', stats: ['CHA', 'SPR'], xp: 30, difficulty: 'hard', helps: ['anxiety'] }),
  q({ id: 'read-before-scroll', title: 'Read 5 pages before you open social media', kind: 'mental', category: 'Growth', stats: ['INT', 'DIS'], xp: 15, difficulty: 'normal' }),
]

/** Used in place of physical quests on rest and sick days. */
export const RECOVERY_QUESTS: QuestDef[] = [
  q({ id: 'rec-rest', title: 'Rest without guilt for an hour', kind: 'standard', category: 'Recovery', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-fluids', title: 'Drink plenty of fluids', kind: 'standard', category: 'Recovery', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-sleep', title: 'Get to bed 30 minutes early', kind: 'standard', category: 'Recovery', stats: ['VIT', 'DIS'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-mobility', title: '10 minutes of gentle mobility', detail: 'Only what feels okay.', kind: 'standard', category: 'Recovery', stats: ['VIT', 'END'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-meal', title: 'Eat one real, nourishing meal', kind: 'standard', category: 'Recovery', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-walk', title: 'Easy 10-minute walk', kind: 'standard', category: 'Recovery', stats: ['END', 'SPR'], xp: 15, difficulty: 'easy', gentle: true, recovery: true, bodyPart: 'legs' }),
]

/** One of these appears the day after a missed quest. */
export const PENALTY_QUESTS: QuestDef[] = [
  q({ id: 'pen-squats', title: 'PENALTY: 100 squats', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'STR'], xp: 20, difficulty: 'hard', bodyPart: 'legs', physical: true }),
  q({ id: 'pen-walk', title: 'PENALTY: 30-minute walk, no phone', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'END'], xp: 20, difficulty: 'hard', bodyPart: 'legs', physical: true }),
  q({ id: 'pen-nophone', title: 'PENALTY: 2 hours with no social media', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS'], xp: 20, difficulty: 'hard' }),
  q({ id: 'pen-reflect', title: 'PENALTY: Write what got in the way and one fix', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'INT'], xp: 20, difficulty: 'normal' }),
  q({ id: 'pen-plank', title: 'PENALTY: 5 minutes of plank, total', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'STR'], xp: 20, difficulty: 'hard', bodyPart: 'core', physical: true }),
]
