# The System: Design Document

The System is a free, no-ads, all-in-one self-improvement app that turns real life into a
role-playing game. You are the Player. The System hands out daily quests, tracks your growth
across eight stats, and rewards consistency with XP, levels, ranks and loot.

It is inspired by the *idea* of a game-like "System" guiding a person's growth. Every visual,
name, piece of text and icon in this app is original. No characters, art, logos or text from
any existing show, comic or game are used.

---

## 1. Principles

| Principle | What it means in practice |
| --- | --- |
| **Free, no ads** | No ads, no paid tiers, no tracking. |
| **Private** | All data lives only on the device (browser storage). No accounts, no servers, no bank links. Backup is a file the Player saves themselves. |
| **All-in-one** | Money, fitness, food, sleep and mental health in one place, and the sections feed each other. |
| **Fresh, not overstimulating** | Variety comes from rotating quests, events and seasons, not from noise. Animations are short, and the app respects iOS "Reduce Motion". |
| **Built for one, ready for many** | Built for Boss first, but nothing personal is hard-coded. Everything (pay schedule, pay type, state, targets) is set by the Player during "Awakening" and can be changed later. |
| **Grows with the builder** | Readable code with comments, so Boss can learn by reading and changing it. |

## 2. Platform

- **Now:** an installable Progressive Web App (PWA). Open the site in Safari on iPhone, tap
  Share, then *Add to Home Screen*. It runs full-screen and works offline.
- **Hosting:** GitHub Pages, deployed automatically by GitHub Actions on every push to `main`.
- **Stack:** React + TypeScript + Vite. Relative asset paths (`base: './'`) so the same build
  can later be wrapped with Capacitor for the App Store.
- **Storage:** `localStorage` for round 1 (one versioned JSON document). Progress photos in round 3
  will move to IndexedDB because images are too large for `localStorage`.
- **Backup:** export to a `.json` file and import it back (Settings).
- **Later (App Store build):** Apple Health import (sleep, workouts) becomes possible only as a native app.

## 3. Look and feel

### Default theme: System Blue ("Glass Window" style, chosen 2026-12-03)
Near-black background with a faint blueprint grid, "System windows" with cut corners and a thin
glowing outline, a monospace readout font (JetBrains Mono) for labels and numbers, a clean body
font (Exo 2), and panels that slide in like holograms. A full-screen "System notice" announces
each day's quests after the morning check-in.

**Stat accent colors**

| Stat | Color |
| --- | --- |
| STR Strength | red |
| END Endurance | orange |
| VIT Vitality | green |
| INT Intellect | purple |
| SPR Spirit | teal |
| CHA Charisma | pink |
| DIS Discipline | silver |
| WLT Wealth | gold |

### Cosmetic themes (earned or bought in the System Shop, round 4)
Crimson Gate, Frost Monarch, Shadow, Golden Sovereign, Verdant, Neon Arcade, Daybreak (light).

Small cosmetics: body-diagram auras, level-up animation and sound packs, quest window frames,
rank badge designs. Some rare themes (for example an S-rank exclusive) are achievement-only and
cannot be bought.

### Ascension
Reaching the top rank and level permanently transforms the whole app from blue into a
violet-and-black theme. It is earned once and kept forever.

## 4. Home screen

Player window (name, rank, level, segmented XP bar, streak, Gold, mood), the stats picture, and a
daily quest panel where the next quests can be checked off.

**Stats picture (default): stat radar.** The 8 stats as a glowing radar chart around the
Player's level, with a dashed outline showing the stat level the next rank gate needs.

**Body Scan (Shop cosmetic, 500 Gold):** a holographic wireframe body with each stat pinned where
it trains. Once bought, Home has a Radar / Body scan switch. Stat placement:

- **Mind, around the head:** INT, SPR, CHA
- **Body, on the figure:** STR (arms and chest), VIT (heart), END (legs)
- **Life, below the figure:** DIS, WLT

The diagram is reactive: each body region glows in its stat color, brighter as that stat grows.
The aura around the figure upgrades with rank. Also on Home: level, rank, XP bar, streak,
today's check-in and quest progress.

## 5. Stats

| Stat | Fed by |
| --- | --- |
| **STR** Strength | lifting, PRs |
| **END** Endurance | cardio |
| **VIT** Vitality | macros, water, sleep, body progress |
| **INT** Intellect | reading, learning, skills, journaling |
| **SPR** Spirit | meditation, mood check-ins, gratitude, calming quests |
| **CHA** Charisma | social quests, kindness |
| **DIS** Discipline | streaks, wake time, no-phone / no-junk, penalties cleared |
| **WLT** Wealth | budget, savings, debt payoff, cooking at home |

Each quest feeds one or two stats. Each stat has its own level. Rank gates require minimums in
**all eight**, so no area can be ignored.

## 6. Progression

### XP and levels
- Levels run **1 to 100**. Level 100 represents reaching the final goal.
- XP comes from progress toward goals: quests, workouts, hitting macros (food has its own daily XP
  allotment), mood check-ins, and clearing the full daily list.
- Round 1 curve: going from level *n* to *n + 1* costs `50 + 10 × n` XP. A steady full day is
  roughly 150 XP, so level 100 takes over a year of consistency. Later rounds add XP for goal
  milestones (goal weight reached, savings goal hit, debt paid off).

### Ranks E, D, C, B, A, S
Ranks are earned through cross-area gates: a minimum Player level **and** a minimum level in
every stat. Ranks are permanent once earned.

| Rank | Player level | Every stat at least |
| --- | --- | --- |
| E | start | - |
| D | 10 | 3 |
| C | 25 | 8 |
| B | 45 | 15 |
| A | 70 | 25 |
| S | 90 | 35 |

Mistakes never remove a rank. They cost the streak, add a penalty task, and later may cost some
progress toward the next gate.

## 7. Daily loop

### Morning check-in
- 5-level mood tap (Rough, Low, Okay, Good, Great) plus optional tags (anxious, stressed, angry,
  tired, sad, calm, motivated, grateful).
- Earns SPR XP.
- Adapts the day's quests: calming quests on rough days, harder quests on great days, and tags
  steer the mental quests (anxiety, anger, low mood).
- Mood patterns appear in the weekly recap (round 4).

### Day conditions
- **Normal.**
- **Rest day:** physical quests become recovery/mobility quests; the streak is kept.
- **Sick (Recovery mode):** streak frozen, no penalties, physical quests swapped for recovery,
  gentle mental quests, XP is 1/4 of a normal day, budget tracks as normal. Soft cap of about 7
  sick days a month (adjustable).
- **Injured:** only the affected body part rests; other quests stay.

### Daily quests
- 3 to 5 standard quests a day (Player setting), randomized daily from the built-in pool plus
  the Player's own custom quests, including diet nudges.
- Each day pairs the standard quests with an **equal number of mental / self-help quests**
  (anxiety, depression, anger). Categories: Mind, Discipline, Wellness, Social, Growth.
- Big challenges (round 4): 30-day no junk food, 75-day discipline run, a book a month.
- Clearing every quest gives a Daily Clear bonus.
- **Missed quests:** the streak is lost and a **penalty task** appears the next day.

### Support / crisis button
Not included for now. Boss will map this out later.

## 8. Money (round 2)

Manual entry only. No bank connections.

- Budget goals and spending limits by category.
- Income per paycheck from hourly wage and expected hours, with overtime.
- Paycheck tax estimate: federal + Michigan first, structured so every state can be added.
- Pay schedule and pay type chosen by the Player (Boss: biweekly, hourly, occasional overtime).
- Weekly hours / time log.
- Paycheck preview before payday, overtime goal suggestions.
- Savings goals with progress bars, bill reminders, debt payoff tracker.
- Real-life rewards (round 4) are tracked in the budget.

**Built in round 2** (MONEY tab: Overview, Pay & hours, Budget, Bills, Savings, Debt):
- Paycheck preview from logged and scheduled shifts (or expected hours when nothing is logged), with
  overtime counted per work week. Taxes: 2026 federal brackets and standard deduction, Social
  Security, Medicare, Michigan 4.25% with exemptions, no-tax states, a custom % for other states,
  city tax, pre-tax 401(k)/insurance and after-tax deductions. Tables live in `src/game/tax.ts`.
- Overtime boost: take-home per overtime hour and hours needed for a goal, a debt or a target.
- Monthly limits per category, spending log, extra income, "left to spend or save".
- Bills with due days; marking one paid logs it as spending. Reminders show on STATUS and in Money
  (3 days out or overdue). Phone push notifications wait for the App Store version.
- Savings goals with progress bars; debt tracker with avalanche or snowball payoff plans.
- WLT XP (once per claim, so no farming): log spending 5 (daily), log hours 5 (daily), bill on time
  10 (late 3), savings deposit 10 (daily), debt payment 15 (daily), goal reached 100, debt cleared
  150, whole month under every limit 50. Each also pays Gold. A deposit of $5+ completes the
  "Move $5 into savings" quest.

## 9. Fitness, body, sleep, food (round 3)

**Fitness:** strength (sets, reps, weight), cardio, routines library, PRs. Cost per workout.

**Body stats:** weight, body fat, measurements, progress photos.

**Sleep:** log bed/wake times or one-tap. Compared to an age-based range (adults 7 to 9 hours),
adjusted up for heavy training or bulking. Sleep score, weekly sleep debt, feeds VIT, and an
earlier-bedtime quest when short.

**Meals:** manual food entry first, optional free food database for eating out. The Player
sets macro targets from a goal. Hitting macros earns food XP.

**Recipes and pantry:** exact-match "what can I make" from pantry ingredients. Pantry updates as
you cook. Recipes store cost and cost per serving (reusing ingredient prices) to filter by price
and plan budget meals. Recipe macros auto-calculate, one-tap log, leftovers tracking, expiring
pantry alerts. Grocery spending connects to the budget.

## 10. Rewards and variety (round 4)

- **Loot drops:** Streak Shield, Double XP Scroll, Cheat Meal Pass.
- **Gold** currency and the **System Shop** (items, cosmetic themes, body diagram effects).
  Already live: quests pay 1 Gold per 5 XP, the daily clear bonus pays double, and the Shop sells
  the Body Scan.
- **Real-life rewards** the Player sets, tied to milestones and tracked in the budget.
- Body diagram glow, aura and frame upgrades by rank.
- Level-up animations and sounds, Quest Complete screens.
- **Titles with perks** (for example *Iron Wallet*: +10% WLT XP).
- **Records / trophy room.**
- **Random encounters:** up to 15 a month, random count and timing, skippable. Examples: phone in
  another room for 30 minutes, text someone, 10 slow breaths, write a worry plus one step, walk 5
  minutes when angry, read 5 pages before scrolling, 3-things grounding, compliment a coworker,
  tidy a surface, step outside, note to future self, look up something new.
- Monthly **boss battles**, weekly **events**, 3 to 5 day **dungeons**, **seasonal** events, hidden
  achievements and titles.
- **Seasons:** winter/holiday is *bulk season* (budget hard, eat to gain); summer is *shred season*.
- **Weekly recap:** XP recap, mood patterns, weekly goal.

## 11. Extras (spread across rounds)

Habit tracker, journal, reminders/notifications, weekly recap, Home Screen quick-add, rest days
that keep streaks, backup to file. Sections connect: grocery spending to meals, streaks unlock
rewards, cooking at home feeds WLT.

## 12. Feature unlocks

- **Public launch (pinned):** a story-style *Awakening* path that unlocks features gradually
  ("reach level X or day X"), plus a setting to unlock everything.
- **Boss's build:** everything unlocked from day one. The code has an `unlockMode` setting
  (`'all'` by default, `'gradual'` for the future path).

## 13. First launch: Awakening

A guided setup screen that collects: name to be called, age, height, weight, goal weight, pay
type, hourly wage, expected weekly hours, pay schedule, state, savings goal and macro targets
(with a suggestion from the goal). Everything else in the app scales from these answers.

---

## Build roadmap

### Round 1: Core loop (this PR)
- App shell, System Blue theme, bottom navigation, installable offline PWA, GitHub Pages deploy.
- Awakening setup.
- Home screen: body diagram with the 8 stats, level, rank, XP, streak.
- Daily mood / condition check-in (normal, rest, sick, injured).
- Daily quests: standard + equal number of mental, adapted to mood, custom quests, penalties.
- XP, Player level, stat levels, rank gates, level-up and rank-up screens.
- Settings: edit profile, quests per day, sick-day cap, unlock mode, backup export/import, reset.

### Round 1.5: New look (follow-up PR)
Glass Window restyle, stat radar on Home, full-screen daily quest notice, Ascension theme (earned
at rank S and level 100, with a preview button), Gold from quests, a Shop tab, and the Body Scan.

### Round 2: Money (built)
Budget and limits, hours log, paycheck and tax preview (federal + Michigan first, all states
later), overtime suggestions, savings goals, bill reminders, debt tracker. Feeds WLT.

### Round 3: Body and food (built)
Two new tabs. STATS moved off the tab bar (tap the stat radar on STATUS) so 7 tabs fit.
- BODY: workouts (sets/reps/weight with tick-off sets, cardio minutes and distance), routines
  library (6 starters + your own), weights pre-filled from last time, records (estimated 1-rep
  max), history, cost per workout from gym membership. Body stats: weight, body fat,
  measurements, 90-day trend, goal progress, progress photos (IndexedDB on the phone, included in
  backups). Sleep: one-tap bed/wake or manual times, age-based range (adults 7-9 h), target +30
  min after hard training and +30 while bulking, score (70 length + 30 bedtime), weekly sleep
  debt, an "earlier bedtime" quest the morning after a short night.
- FUEL: food log vs macro targets, food XP allotment (40 VIT/day: 5 per meal slot, 10 protein,
  10 calories on target checked next morning), one-tap saved foods, optional Open Food Facts
  search (only the search words leave the phone), eating out can log to the budget. Recipes with
  cost and macros per serving from ingredient prices, exact-match "what can I make", cook = pantry
  deducted + servings logged + leftovers, price filters. Pantry with restock (updates price,
  can log Groceries spending), expiring alerts, leftovers that expire after N days.
- XP: lifting +30 STR, cardio +20 END (once a day), each new record +15 STR, weigh-in +5 VIT,
  measurements/photo +10 VIT a week, +50 VIT per 25% to goal weight, sleep 5-15 VIT, cooking at
  home +10 WLT/VIT. Matching daily quests auto-complete (lifting, cardio, walk, 5K, protein, cook).

### Round 4: Rewards and variety
Part 1 (built): loot, titles, themes and cosmetics, real-life rewards. The SHOP tab has four
sections: Loot, Looks, Titles, Real rewards.
- **Loot:** Streak Shield (300 Gold; used by itself on a missed day, streak survives, penalty still
  comes), Double XP Scroll (250; all XP doubled for the rest of the day), Cheat Meal Pass (150;
  calorie check counts as on target, no-junk / no-soda / calorie quests completed). Drops: 40%
  chance on a daily clear (seeded per day, so no re-rolling), a Streak Shield every 7 streak days,
  a Double XP Scroll every 5 levels.
- **Titles:** 20 titles, one worn at a time, with XP perks: one per stat at stat level 5 (+10%,
  e.g. Iron Wallet = +10% WLT), streak titles (Seven Suns, Unbroken), rank titles (Gatebreaker,
  High Gate, Apex), Debt Slayer, Iron Regular, Home Chef, and three hidden ones. Defined in
  `src/data/titles.ts`.
- **Themes:** Crimson Gate, Frost Monarch, Shadow, Verdant (900), Golden Sovereign, Neon Arcade
  (1200), Daybreak light (900). Earned only: Ascension, Starfall (rank S), Eclipse (100-day best
  streak). Colors in `src/cosmetics.css`, list in `src/data/cosmetics.ts`.
- **Small cosmetics:** auras around the stats picture (Ember, Tide, Storm, Prism; earned-only Crown
  of Eight), plus a free rank glow that brightens each rank; window frames (Double line,
  Targeting brackets, Circuit trace); rank badges (Hex plate, Crest, Diamond; earned-only
  Veteran); level-up packs (Classic, Shatter, Surge, Bloom) with sounds made by the phone
  (Web Audio, no files), and a sound on/off switch.
- **Real-life rewards:** the Player sets a treat and a milestone (level, streak, rank, stat level or
  a savings goal). It unlocks by itself; claiming it logs the cost as spending in the budget.
- Pop-up System notices announce loot, titles and unlocks.

Part 2 (built): the QUESTS tab has four sections: Daily, Adventures, Recap, Records. STATUS shows
an Adventure panel (event, boss HP, dungeon) and any waiting encounter. Rules in
`src/game/adventure.ts`, content in `src/data/adventure.ts`, saved under `GameState.adventure`.
- **Random encounters:** 8 to 15 a month on random days, each appearing at a random hour between
  9 AM and 8 PM, from the approved list. Done pays 10-20 XP, Skip costs nothing, unanswered ones
  fade at midnight.
- **Weekly events** (Monday to Sunday): one stat gets +25% XP all week (Iron Week, Library Week,
  Market Week...), plus 150 Gold for earning a set amount of that stat's XP.
- **Seasons:** Bulk (Dec-Feb, +10% STR/VIT), Bloom (Mar-May, SPR/CHA), Shred (Jun-Aug, END/DIS),
  Harvest (Sep-Nov, INT/WLT). Clearing 30 days in a season earns its trophy (+300 Gold).
- **Monthly boss:** every XP earned that month is damage, the boss's weak stat hits double (HP
  2,400-2,800, about 17 solid days). Defeat it for +200 XP, 400 Gold and a Double XP Scroll; if it
  survives it escapes with no penalty.
- **Dungeons:** 3 to 5 day runs with one rule a day (Iron Crypt, Ember Trail, Protein Mines, Sleep
  Sanctum, Quiet Halls, Ledger Vault, Clockwork Spire), checked from real logs. Clear = XP, Gold and
  a Streak Shield. A missed day collapses it. One at a time.
- **Big challenges:** 30 Days Clean (tick each day; a done no-junk quest or Cheat Meal Pass counts),
  the 75-Day Run (clear every quest; sick days pause it), A Book a Month (40 INT XP per book, 12
  books). Finishing one unlocks a title.
- **Weekly recap:** XP and XP by stat (from week snapshots), days cleared, quests, mood chart,
  average mood and most common tags, workouts, average sleep, spending, encounters; this week and
  last week. **Weekly goal:** pick one (clear days, XP, workouts, check-ins, sleep nights) for +50
  DIS XP and 100 Gold.
- **Records:** personal records, 20 achievements (7 hidden as ??? until earned, 50 Gold each) and
  season trophies. New titles: Clean Slate, The Seventy-Five, Boss Hunter, Gate Delver.

(The gradual unlock path stays pinned for the public launch.)

### Round 5: Habits, journal, reminders, meals, and a bigger quest pool (built)
- **Daily quests:** a completed quest clears off the list for the rest of the day (tucked under
  "Completed today", where a mistaken tap can be undone). Each check-in draws a fresh set:
  quests from yesterday are 10x less likely, 2 days ago ~3x, 3 days ago a little less, so
  favorites still rotate back in. The pool is 241 quests (129 body & life, 87 mind, 14 rest/sick,
  10 penalties) in `src/data/questPool.ts`. QUESTS › Daily › System quest pool lets the Player
  switch off any built-in quest (`settings.hiddenQuests`).
- **Habits** (QUESTS › Habits, also tickable on STATUS): build or quit habits, any days of the
  week, streaks that skip unscheduled days, a 7-day grid (tap to fix a forgotten day), best
  streak and 30-day rate. +5 XP per tick to the habit's stat (30/day cap), streak bonuses at
  7/30/100 days. Never any penalties.
- **Journal** (QUESTS › Journal): prompt of the day (gentle prompts on rough days), mood tag,
  search, edit/delete. +10 INT/SPR once a day for 15+ words; 100+ words clears a "Journal for 10
  minutes" quest.
- **Reminders** (SYSTEM › Reminders, shown on STATUS as System alerts): your own reminders by time
  and weekday, plus built-in nudges (quests left after 7 PM, habits after 8 PM, bedtime, bills
  due, backup, optional journal). iPhone web apps can't fire a timed notification on their own,
  so alerts appear when the app is open; "Add to Calendar" exports a repeating calendar event with
  an alert for a real phone notification.
- **Backup reminder:** every 7 days by default (3/7/14/30), with a one-tap "Back up now".
- **My meals** (FUEL › Today): save a meal slot's foods as a meal, then log it all with one tap.
