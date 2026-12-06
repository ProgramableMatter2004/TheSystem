// The built-in quest pool. Add, edit or remove quests freely: the daily picker reads this list.
// Fields are explained in game/types.ts (QuestDef).
import type { QuestDef } from '../game/types'

const q = (d: QuestDef) => d

// Short helpers for the big lists below. XP comes from difficulty unless a quest sets its own.
type Extra = Partial<Omit<QuestDef, 'id' | 'title' | 'kind' | 'category' | 'stats' | 'difficulty'>>
const XP_BY_DIFFICULTY = { easy: 15, normal: 20, hard: 30 } as const
/** A body & life quest: std(id, title, category, stats, difficulty, extras). */
const std = (id: string, title: string, category: string, stats: QuestDef['stats'], difficulty: QuestDef['difficulty'], extra: Extra = {}): QuestDef =>
  q({ id, title, kind: 'standard', category, stats, difficulty, xp: XP_BY_DIFFICULTY[difficulty], ...extra })
/** A mental / self-help quest. */
const mind = (id: string, title: string, category: string, stats: QuestDef['stats'], difficulty: QuestDef['difficulty'], extra: Extra = {}): QuestDef =>
  q({ id, title, kind: 'mental', category, stats, difficulty, xp: XP_BY_DIFFICULTY[difficulty] - 5, ...extra })
/** Physical training quest flags. */
const body = (bodyPart?: QuestDef['bodyPart'], extra: Extra = {}): Extra => ({ physical: true, bodyPart, ...extra })
const gentle: Extra = { gentle: true }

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
  // ===== Expanded pool (round 5) =====
  // Training: STR
  std('dips-30', '30 chair or bench dips', 'Training', ['STR'], 'normal', body('arms')),
  std('lunges-40', '40 lunges, 20 each leg', 'Training', ['STR', 'END'], 'normal', body('legs')),
  std('wall-sit-3', 'Wall sit, 3 minutes total', 'Training', ['STR', 'DIS'], 'normal', body('legs')),
  std('glute-bridge-50', '50 glute bridges', 'Training', ['STR'], 'easy', body('legs')),
  std('pike-pushups-20', '20 pike push-ups', 'Training', ['STR'], 'hard', body('arms', { detail: 'Hips high, lower your head toward the floor. Builds shoulders.' })),
  std('diamond-pushups-25', '25 diamond push-ups', 'Training', ['STR'], 'hard', body('arms')),
  std('supermans', '3 sets of 15 supermans', 'Training', ['STR'], 'easy', body('back', { detail: 'Lie face down, lift arms and legs, hold a second.' })),
  std('dead-hang', 'Hang from a bar, 2 minutes total', 'Training', ['STR', 'DIS'], 'hard', body('back')),
  std('farmer-carry', 'Farmer carry: 5 minutes walking with heavy weights', 'Training', ['STR', 'END'], 'normal', body('back', { detail: 'Dumbbells, kettlebells or full grocery bags.' })),
  std('calf-raises-100', '100 calf raises', 'Training', ['STR'], 'easy', body('legs')),
  std('leg-raises-30', '30 leg raises', 'Training', ['STR'], 'normal', body('core')),
  std('side-plank', 'Side plank, 1 minute each side', 'Training', ['STR', 'DIS'], 'normal', body('core')),
  std('burpees-50', '50 burpees', 'Training', ['STR', 'END'], 'hard', body('legs', { xp: 35 })),
  std('beat-a-record', 'Beat one lifting record', 'Training', ['STR', 'DIS'], 'hard', body(undefined, { detail: 'More weight or more reps than last time on any lift.', xp: 35 })),
  std('pushup-ladder', 'Push-up ladder: 1 up to 10 (55 reps)', 'Training', ['STR', 'DIS'], 'hard', body('arms')),
  std('step-ups-60', '60 step-ups on a stair or bench', 'Training', ['STR', 'END'], 'normal', body('legs')),
  std('grip-work', '5 minutes of grip work', 'Training', ['STR'], 'easy', body('arms', { detail: 'Grip trainer, towel wring, or hold something heavy.' })),
  std('rows-50', '50 rows', 'Training', ['STR'], 'normal', body('back', { detail: 'Dumbbell, band, backpack or under a sturdy table.' })),
  std('hollow-hold', 'Hollow body hold, 2 minutes total', 'Training', ['STR', 'DIS'], 'hard', body('core')),
  std('warm-up-right', 'Warm up for 10 minutes before you train', 'Training', ['VIT', 'STR'], 'easy', body()),

  // Cardio: END
  std('walk-after-meal', '10-minute walk after a meal', 'Cardio', ['END', 'VIT'], 'easy', body('legs', gentle)),
  std('jump-rope-10', '10 minutes of jump rope or jumping jacks', 'Cardio', ['END'], 'hard', body('legs')),
  std('bike-20', '20-minute bike ride', 'Cardio', ['END'], 'normal', body('legs')),
  std('steps-12k', 'Hit 12,000 steps', 'Cardio', ['END', 'DIS'], 'hard', body('legs')),
  std('intervals-15', '15 minutes of intervals', 'Cardio', ['END'], 'hard', body('legs', { detail: '30 seconds hard, 90 seconds easy, repeat.' })),
  std('park-far', 'Park far away or get off a stop early and walk', 'Cardio', ['END'], 'easy', body('legs', gentle)),
  std('dance-4', 'Dance to 4 songs', 'Cardio', ['END', 'SPR'], 'easy', body('legs')),
  std('hike-45', 'Hike or walk somewhere new for 45 minutes', 'Cardio', ['END', 'SPR'], 'hard', body('legs')),
  std('swim-row-20', '20 minutes of swimming or rowing', 'Cardio', ['END', 'STR'], 'hard', body('back')),
  std('walk-call', 'Take a call or podcast on a walk', 'Cardio', ['END', 'CHA'], 'easy', body('legs', gentle)),
  std('shadowbox-10', '10 minutes of shadowboxing', 'Cardio', ['END', 'STR'], 'normal', body('arms')),

  // Fuel: VIT
  std('fruit-2', 'Eat 2 servings of fruit', 'Fuel', ['VIT'], 'easy', gentle),
  std('protein-breakfast', 'Breakfast with 25 g of protein or more', 'Fuel', ['VIT', 'STR'], 'normal'),
  std('no-late-snack', 'No eating in the 2 hours before bed', 'Fuel', ['VIT', 'DIS'], 'normal'),
  std('water-first', 'Drink a full glass of water right after waking', 'Fuel', ['VIT'], 'easy', gentle),
  std('no-fast-food', 'No fast food today', 'Fuel', ['VIT', 'WLT'], 'normal'),
  std('all-home-meals', 'Every meal today is home-made', 'Fuel', ['VIT', 'WLT'], 'hard'),
  std('meal-prep', 'Prep tomorrow\'s lunch tonight', 'Fuel', ['VIT', 'WLT'], 'normal'),
  std('whole-grain', 'Eat a whole-grain or bean dish', 'Fuel', ['VIT'], 'easy', gentle),
  std('no-sweets', 'No sweets or desserts today', 'Fuel', ['VIT', 'DIS'], 'hard'),
  std('weigh-in', 'Weigh in and log it in BODY', 'Fuel', ['VIT'], 'easy', gentle),
  std('caffeine-cutoff', 'No caffeine after 2 PM', 'Fuel', ['VIT', 'DIS'], 'normal'),
  std('slow-meal', 'Eat one meal slowly, no screen', 'Fuel', ['VIT', 'SPR'], 'easy', gentle),
  std('new-veggie', 'Try a vegetable or recipe you\'ve never had', 'Fuel', ['VIT', 'INT'], 'normal'),
  std('log-all-food', 'Log every meal in BODY › Fuel today', 'Fuel', ['VIT', 'DIS'], 'normal'),

  // Sleep
  std('screens-off-bed', 'Screens off 30 minutes before bed', 'Sleep', ['VIT', 'DIS'], 'normal', gentle),
  std('wake-same-time', 'Wake within 30 minutes of your usual time', 'Sleep', ['DIS', 'VIT'], 'normal', { detail: 'Even on a day off.' }),
  std('sleep-cave', 'Set up your room for sleep: dark, cool and quiet', 'Sleep', ['VIT'], 'easy', gentle),
  std('wind-down', 'A 15-minute wind-down routine before bed', 'Sleep', ['VIT', 'SPR'], 'easy', gentle),

  // Discipline: DIS
  std('inbox-zero', 'Clear your inbox or notifications to zero', 'Discipline', ['DIS', 'INT'], 'normal'),
  std('deep-work-45', '45 minutes of focused work, phone away', 'Discipline', ['DIS', 'INT'], 'hard'),
  std('chore-sprint', '15-minute chore sprint', 'Discipline', ['DIS'], 'easy', gentle),
  std('dishes-done', 'Go to bed with no dirty dishes', 'Discipline', ['DIS'], 'easy', gentle),
  std('laundry-full', 'One load of laundry, washed, dried and put away', 'Discipline', ['DIS'], 'normal'),
  std('no-short-video', 'No short-form video today', 'Discipline', ['DIS', 'INT'], 'hard', { detail: 'Reels, Shorts, TikTok.' }),
  std('posture-checks', 'Check and fix your posture 5 times today', 'Discipline', ['DIS', 'VIT'], 'easy', gentle),
  std('ready-tonight', 'Lay out tomorrow\'s clothes and bag tonight', 'Discipline', ['DIS'], 'easy', gentle),
  std('grayscale', 'Put your phone in grayscale for the day', 'Discipline', ['DIS', 'SPR'], 'hard', { detail: 'Settings › Accessibility › Display & Text Size › Color Filters.' }),
  std('declutter-10', 'Get rid of 10 things you don\'t need', 'Discipline', ['DIS', 'WLT'], 'normal'),
  std('car-or-bag', 'Clean out your car or your bag', 'Discipline', ['DIS'], 'easy', gentle),
  std('early-start', 'Start work or your first task 10 minutes early', 'Discipline', ['DIS'], 'normal'),

  // Money: WLT
  std('check-balances', 'Check your balances and update your budget', 'Money', ['WLT'], 'easy', gentle),
  std('price-compare', 'Compare prices before one purchase', 'Money', ['WLT', 'INT'], 'easy'),
  std('list-shopping', 'Shop with a list and stick to it', 'Money', ['WLT', 'DIS'], 'normal'),
  std('coffee-home', 'Make your coffee or drink at home instead of buying it', 'Money', ['WLT'], 'easy'),
  std('save-10', 'Move $10 or more into savings', 'Money', ['WLT'], 'normal'),
  std('debt-extra', 'Put something extra toward a debt', 'Money', ['WLT', 'DIS'], 'hard'),
  std('sell-something', 'List one thing you don\'t need for sale', 'Money', ['WLT'], 'normal'),
  std('money-learn', '15 minutes learning about personal finance', 'Money', ['WLT', 'INT'], 'normal'),
  std('bills-ahead', 'Look over your next 3 bills and their due dates', 'Money', ['WLT'], 'easy', gentle),
  std('wait-24', 'Wait 24 hours before any non-essential purchase', 'Money', ['WLT', 'DIS'], 'normal'),
  std('lower-a-bill', 'Call or chat to lower one bill', 'Money', ['WLT', 'CHA'], 'hard', { detail: 'Phone, internet, insurance. Ask what deals they have.' }),
  std('free-fun', 'Do something fun that costs nothing', 'Money', ['WLT', 'SPR'], 'easy', gentle),
  std('use-pantry', 'Cook from what\'s already in the pantry', 'Money', ['WLT', 'VIT'], 'normal'),
  std('log-hours', 'Log this week\'s work hours in MONEY', 'Money', ['WLT'], 'easy', gentle),

  // Learning: INT
  std('podcast-learn', 'Listen to an educational podcast episode', 'Learning', ['INT'], 'easy', gentle),
  std('code-30', 'Code or build something for 30 minutes', 'Learning', ['INT', 'DIS'], 'hard'),
  std('language-15', '15 minutes of a new language', 'Learning', ['INT'], 'normal'),
  std('teach-back', 'Explain something you learned to someone', 'Learning', ['INT', 'CHA'], 'normal'),
  std('documentary', 'Watch a documentary or a lecture', 'Learning', ['INT'], 'easy', gentle),
  std('book-notes', 'Write 3 takeaways from what you\'re reading', 'Learning', ['INT'], 'normal'),
  std('puzzle', 'Solve a puzzle: chess, sudoku or a crossword', 'Learning', ['INT'], 'easy', gentle),
  std('design-study', 'Study an app or design you like and note why it works', 'Learning', ['INT'], 'normal'),
  std('one-lesson', 'Finish one tutorial or course lesson', 'Learning', ['INT', 'DIS'], 'normal'),
  std('read-50', 'Read 50 pages', 'Learning', ['INT', 'DIS'], 'hard', { xp: 35 }),

  // Social: CHA
  std('shared-meal', 'Share a meal with someone', 'Social', ['CHA', 'VIT'], 'normal'),
  std('new-conversation', 'Start a conversation with someone new', 'Social', ['CHA'], 'hard'),
  std('help-coworker', 'Help a coworker with something', 'Social', ['CHA', 'DIS'], 'normal'),
  std('names-and-eyes', 'Greet people by name with eye contact today', 'Social', ['CHA'], 'easy'),
  std('group-thing', 'Join a class, game night or group activity', 'Social', ['CHA', 'SPR'], 'hard'),
  std('host-or-invite', 'Invite someone over or out', 'Social', ['CHA'], 'normal'),

  // Spirit: SPR
  std('morning-light', '10 minutes of morning daylight', 'Outdoors', ['SPR', 'VIT'], 'easy', gentle),
  std('nature-30', '30 minutes in nature', 'Outdoors', ['SPR', 'END'], 'normal'),
  std('sunset', 'Watch the sunset or the sky for 5 minutes', 'Outdoors', ['SPR'], 'easy', gentle),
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
  // ===== Expanded pool (round 5) =====
  // Mind
  mind('body-scan', 'Body scan for 5 minutes', 'Mind', ['SPR'], 'easy', { ...gentle, helps: ['anxiety'], detail: 'Notice each part of you, head to toe, without changing anything.' }),
  mind('breath-478', '4-7-8 breathing, 4 rounds', 'Mind', ['SPR'], 'easy', { ...gentle, helps: ['anxiety', 'anger'], detail: 'In for 4, hold for 7, out slowly for 8.' }),
  mind('name-it', 'Name what you feel, in one word, 3 times today', 'Mind', ['SPR', 'INT'], 'easy', { ...gentle, helps: ['anxiety', 'anger', 'low'] }),
  mind('worry-window', 'Give worries a 15-minute window, park them the rest of the day', 'Mind', ['SPR', 'DIS'], 'normal', { helps: ['anxiety'] }),
  mind('mindful-walk', '10-minute walk noticing sounds and steps', 'Mind', ['SPR', 'END'], 'easy', { ...gentle, helps: ['anxiety', 'low'], bodyPart: 'legs' }),
  mind('control-split', 'Split one problem into "can control" and "can\'t control"', 'Mind', ['SPR', 'INT'], 'normal', { helps: ['anxiety'] }),
  mind('kind-words', 'Say one kind thing to yourself, out loud', 'Mind', ['SPR'], 'easy', { ...gentle, helps: ['low', 'anxiety'] }),
  mind('muscle-relax', 'Tense and release each muscle group, 5 minutes', 'Mind', ['SPR'], 'easy', { ...gentle, helps: ['anxiety', 'anger'] }),
  mind('meditate-10', 'Meditate for 10 minutes', 'Mind', ['SPR'], 'normal', { helps: ['anxiety', 'low'] }),
  mind('sit-still', 'Sit still with no phone for 2 minutes', 'Mind', ['SPR', 'DIS'], 'easy', { ...gentle, helps: ['anxiety'] }),
  mind('evidence-check', 'For one anxious thought, list evidence for and against', 'Mind', ['SPR', 'INT'], 'normal', { helps: ['anxiety', 'low'] }),
  mind('picture-it', 'Picture tomorrow going well, for 3 minutes', 'Mind', ['SPR'], 'easy', { ...gentle, helps: ['anxiety'] }),
  mind('silent-meal', 'Eat one meal in silence, just tasting it', 'Mind', ['SPR', 'VIT'], 'normal', { helps: ['anxiety'] }),

  // Discipline (mental)
  mind('two-minute-rule', 'Do every under-2-minute task right away', 'Discipline', ['DIS'], 'normal', { helps: ['low'] }),
  mind('single-task', 'Single-task for one hour: one tab, one app', 'Discipline', ['DIS', 'INT'], 'normal', { helps: ['anxiety'] }),
  mind('urge-wait', 'When an urge hits, wait 10 minutes before acting', 'Discipline', ['DIS', 'SPR'], 'normal', { helps: ['anger'] }),
  mind('small-promise', 'Keep one small promise to yourself', 'Discipline', ['DIS', 'SPR'], 'easy', { ...gentle, helps: ['low'] }),
  mind('no-complaints', 'Go half a day without complaining', 'Discipline', ['DIS', 'CHA'], 'hard', { helps: ['anger', 'low'] }),
  mind('timebox', 'Block out time on your calendar for today\'s top 3', 'Discipline', ['DIS', 'INT'], 'normal', { helps: ['anxiety'] }),
  mind('hardest-first', 'Do the hardest task first', 'Discipline', ['DIS'], 'hard', { helps: ['low'] }),
  mind('mute-an-app', 'Turn off notifications for one app that drains you', 'Discipline', ['DIS', 'SPR'], 'easy', { ...gentle, helps: ['anxiety'] }),
  mind('phone-free-meal', 'Phone-free for every meal today', 'Discipline', ['DIS', 'SPR'], 'normal', { helps: ['anxiety'] }),

  // Wellness
  mind('tension-stretch', 'Stretch for 5 minutes when you feel tense', 'Wellness', ['SPR', 'VIT'], 'easy', { ...gentle, helps: ['anger', 'anxiety'] }),
  mind('warm-drink', 'Make a warm drink and drink it slowly', 'Wellness', ['SPR'], 'easy', { ...gentle, helps: ['anxiety'] }),
  mind('power-nap', 'Rest or nap for 20 minutes if you\'re worn out', 'Wellness', ['VIT', 'SPR'], 'easy', { ...gentle, helps: ['low'] }),
  mind('cold-splash', 'Splash cold water on your face when stress spikes', 'Wellness', ['SPR'], 'easy', { ...gentle, helps: ['anger', 'anxiety'] }),
  mind('lift-song', 'Play a song that lifts you and really listen', 'Wellness', ['SPR'], 'easy', { ...gentle, helps: ['low'] }),
  mind('fresh-air', 'Open a window and air out your room', 'Wellness', ['SPR', 'VIT'], 'easy', { ...gentle, helps: ['low'] }),
  mind('screen-breaks', 'A 10-minute screen break every 2 hours', 'Wellness', ['SPR', 'VIT'], 'normal', { helps: ['anxiety'] }),
  mind('hobby-30', '30 minutes on a hobby, just for fun', 'Wellness', ['SPR', 'INT'], 'normal', { helps: ['low'] }),
  mind('laugh', 'Watch or read something that makes you laugh', 'Wellness', ['SPR'], 'easy', { ...gentle, helps: ['low'] }),
  mind('make-something', 'Draw, write or make something for 10 minutes', 'Wellness', ['SPR', 'INT'], 'easy', { ...gentle, helps: ['low', 'anxiety'] }),
  mind('hard-exercise-anger', 'Burn off anger: 20 hard push-ups or a fast walk', 'Wellness', ['SPR', 'STR'], 'normal', { helps: ['anger'] }),

  // Social
  mind('just-listen', 'In one conversation, just listen: no phone, no planning a reply', 'Social', ['CHA'], 'normal', { helps: ['anger'] }),
  mind('apologize', 'Sincerely apologize for something', 'Social', ['CHA', 'SPR'], 'hard', { helps: ['anger'] }),
  mind('ask-for-help', 'Ask someone for help with something', 'Social', ['CHA'], 'normal', { helps: ['low', 'anxiety'] }),
  mind('check-on-friend', 'Ask a friend how they\'re really doing', 'Social', ['CHA', 'SPR'], 'easy', { ...gentle, helps: ['low'] }),
  mind('celebrate-them', 'Celebrate someone else\'s win with them', 'Social', ['CHA'], 'easy'),
  mind('voice-note', 'Send a voice message instead of a text', 'Social', ['CHA'], 'easy', { ...gentle, helps: ['low'] }),
  mind('say-no', 'Say no to one thing you don\'t have room for', 'Social', ['CHA', 'DIS'], 'hard', { helps: ['anxiety', 'anger'] }),
  mind('gratitude-letter', 'Write a thank-you message to someone who helped you', 'Social', ['CHA', 'SPR'], 'normal', { helps: ['low'] }),
  mind('let-go-grudge', 'Let go of one small grudge', 'Social', ['SPR', 'CHA'], 'normal', { helps: ['anger'] }),
  mind('smile-hello', 'Smile and say hello to 3 people', 'Social', ['CHA'], 'easy', { ...gentle, helps: ['low'] }),
  mind('reconnect', 'Reach out to an old friend', 'Social', ['CHA'], 'normal', { helps: ['low'] }),

  // Growth
  mind('day-review', 'Write what went well today and one thing to improve', 'Growth', ['SPR', 'INT'], 'easy', { ...gentle, helps: ['low'] }),
  mind('goal-check', 'Re-read your goals and pick one step for this week', 'Growth', ['INT', 'DIS'], 'normal', { helps: ['low'] }),
  mind('fear-step', 'Do one small thing that scares you', 'Growth', ['SPR', 'CHA'], 'hard', { helps: ['anxiety'] }),
  mind('values-3', 'Write down 3 values you want to live by', 'Growth', ['SPR', 'INT'], 'normal', { helps: ['low'] }),
  mind('proud-of', 'Write one thing you did well this week', 'Growth', ['SPR'], 'easy', { ...gentle, helps: ['low'] }),
  mind('mistake-lesson', 'Write one mistake and what it taught you', 'Growth', ['INT', 'SPR'], 'normal', { helps: ['anger', 'low'] }),
  mind('quote-why', 'Find a quote that fits your week and write why', 'Growth', ['INT', 'SPR'], 'easy', gentle),
  mind('skill-step', 'Pick a skill to improve and take its first step', 'Growth', ['INT', 'DIS'], 'normal'),
  mind('past-you', 'Compare yourself to you 3 months ago, not to others', 'Growth', ['SPR'], 'easy', { ...gentle, helps: ['low'] }),
  mind('tomorrow-intent', 'Set one intention for tomorrow', 'Growth', ['SPR', 'DIS'], 'easy', gentle),
  mind('money-worry', 'Write down one money worry and one step for it', 'Growth', ['WLT', 'SPR'], 'easy', { ...gentle, helps: ['anxiety'] }),
  mind('cant-buy', 'List 3 good things in your life money can\'t buy', 'Growth', ['SPR', 'WLT'], 'easy', { ...gentle, helps: ['low'] }),
  mind('face-the-number', 'Look at one money number you\'ve been avoiding', 'Growth', ['WLT', 'DIS'], 'hard', { helps: ['anxiety'] }),
  mind('journal-prompt', 'Answer today\'s journal prompt', 'Growth', ['SPR', 'INT'], 'easy', { ...gentle, helps: ['anxiety', 'low'] }),
]

/** Used in place of physical quests on rest and sick days. */
export const RECOVERY_QUESTS: QuestDef[] = [
  q({ id: 'rec-rest', title: 'Rest without guilt for an hour', kind: 'standard', category: 'Recovery', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-fluids', title: 'Drink plenty of fluids', kind: 'standard', category: 'Recovery', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-sleep', title: 'Get to bed 30 minutes early', kind: 'standard', category: 'Recovery', stats: ['VIT', 'DIS'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-mobility', title: '10 minutes of gentle mobility', detail: 'Only what feels okay.', kind: 'standard', category: 'Recovery', stats: ['VIT', 'END'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-meal', title: 'Eat one real, nourishing meal', kind: 'standard', category: 'Recovery', stats: ['VIT'], xp: 15, difficulty: 'easy', gentle: true, recovery: true }),
  q({ id: 'rec-walk', title: 'Easy 10-minute walk', kind: 'standard', category: 'Recovery', stats: ['END', 'SPR'], xp: 15, difficulty: 'easy', gentle: true, recovery: true, bodyPart: 'legs' }),
  std('rec-warm-drink', 'Warm tea, broth or soup', 'Recovery', ['VIT'], 'easy', { gentle: true, recovery: true }),
  std('rec-breathe', '5 minutes of slow breathing', 'Recovery', ['SPR', 'VIT'], 'easy', { gentle: true, recovery: true }),
  std('rec-nap', 'Take a nap', 'Recovery', ['VIT'], 'easy', { gentle: true, recovery: true }),
  std('rec-bath', 'Warm shower or bath', 'Recovery', ['VIT', 'SPR'], 'easy', { gentle: true, recovery: true }),
  std('rec-ice-heat', 'Ice or heat whatever is sore, 15 minutes', 'Recovery', ['VIT'], 'easy', { gentle: true, recovery: true }),
  std('rec-foam', 'Foam roll or massage tight spots, 10 minutes', 'Recovery', ['VIT', 'END'], 'easy', { gentle: true, recovery: true }),
  std('rec-low-screen', 'One hour of low-screen rest', 'Recovery', ['VIT', 'SPR'], 'easy', { gentle: true, recovery: true }),
  std('rec-easy-plan', 'Write a light plan for when you\'re back to full strength', 'Recovery', ['INT', 'DIS'], 'easy', { gentle: true, recovery: true }),
]

/** One of these appears the day after a missed quest. */
export const PENALTY_QUESTS: QuestDef[] = [
  q({ id: 'pen-squats', title: 'PENALTY: 100 squats', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'STR'], xp: 20, difficulty: 'hard', bodyPart: 'legs', physical: true }),
  q({ id: 'pen-walk', title: 'PENALTY: 30-minute walk, no phone', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'END'], xp: 20, difficulty: 'hard', bodyPart: 'legs', physical: true }),
  q({ id: 'pen-nophone', title: 'PENALTY: 2 hours with no social media', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS'], xp: 20, difficulty: 'hard' }),
  q({ id: 'pen-reflect', title: 'PENALTY: Write what got in the way and one fix', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'INT'], xp: 20, difficulty: 'normal' }),
  q({ id: 'pen-plank', title: 'PENALTY: 5 minutes of plank, total', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'STR'], xp: 20, difficulty: 'hard', bodyPart: 'core', physical: true }),
  q({ id: 'pen-burpees', title: 'PENALTY: 50 burpees', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'END'], xp: 20, difficulty: 'hard', bodyPart: 'legs', physical: true }),
  q({ id: 'pen-cold', title: 'PENALTY: 2-minute cold shower', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'VIT'], xp: 20, difficulty: 'hard' }),
  q({ id: 'pen-clean', title: 'PENALTY: 30-minute deep clean', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS'], xp: 20, difficulty: 'hard' }),
  q({ id: 'pen-no-sugar', title: 'PENALTY: No sweets or junk food all day', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'VIT'], xp: 20, difficulty: 'hard' }),
  q({ id: 'pen-read', title: 'PENALTY: Read 20 pages, phone in another room', detail: 'Owed from a missed day.', kind: 'penalty', category: 'Penalty', stats: ['DIS', 'INT'], xp: 20, difficulty: 'normal' }),
]

/** Every built-in quest that can show up in the daily draw (for the quest pool browser). */
export const ALL_DAILY_QUESTS: QuestDef[] = [...STANDARD_QUESTS, ...MENTAL_QUESTS, ...RECOVERY_QUESTS]
