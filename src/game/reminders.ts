// Reminders: what the System should nudge you about right now.
//
// Honest limits: a Home Screen web app on iPhone can't wake itself up to send a notification
// at a set time (that needs a server, which this private app doesn't have). So reminders show
// inside the app, at the top of STATUS, whenever you open it. For a real alarm on the phone,
// any reminder can be added to the iPhone Calendar (icsFor below), which does notify on time.
import type { BuiltInReminder, GameState, Reminder, RemindersState } from './types'
import { addDays, dateKey, daysBetween, parseKey } from './dates'
import { isCleared } from './daily'
import { habitsFor, isDone } from './habits'
import { billsDueSoon } from './money'

export function newReminders(): RemindersState {
  return {
    list: [],
    builtIn: { quests: true, habits: true, bedtime: true, bills: true, backup: true, journal: false },
    dismissed: {},
    lastBackup: null,
    backupEvery: 7,
  }
}

export const BUILT_IN_LABELS: Record<BuiltInReminder, string> = {
  quests: 'Quests left (after 7 PM)',
  habits: 'Habits left (after 8 PM)',
  bedtime: 'Bedtime coming up (1 hour before)',
  bills: 'Bills due today or overdue',
  backup: 'Time to back up your data',
  journal: 'No journal entry yet (after 9 PM)',
}

/** Where tapping an alert takes you. */
export type AlertGo = 'quests' | 'habits' | 'journal' | 'money' | 'body' | 'backup'

export interface Alert {
  id: string
  title: string
  detail: string
  go?: AlertGo
  warn?: boolean
}

const minutesOf = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

/** "8:30 PM" from "20:30". */
export function timeText(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${suffix}`
}

/** Days since the last backup (or since the app was set up, if never). */
export function daysSinceBackup(state: GameState, today: string): number {
  return daysBetween(state.reminders.lastBackup ?? dateKey(new Date(state.createdAt)), today)
}

/** Everything due right now that hasn't been dismissed today. */
export function dueAlerts(state: GameState, now: Date = new Date()): Alert[] {
  const today = dateKey(now)
  const r = state.reminders
  const mins = now.getHours() * 60 + now.getMinutes()
  const out: Alert[] = []

  // The Player's own reminders, once their time has passed on a scheduled day.
  for (const rem of r.list) {
    if (rem.on && rem.days.includes(now.getDay()) && mins >= minutesOf(rem.time)) {
      out.push({ id: rem.id, title: rem.title, detail: `Reminder · ${timeText(rem.time)}` })
    }
  }

  const day = state.days[today]
  if (r.builtIn.quests && day && !isCleared(day) && mins >= 19 * 60) {
    const left = day.quests.filter((q) => !q.done).length
    out.push({
      id: 'b:quests',
      title: `${left} quest${left === 1 ? '' : 's'} left today`,
      detail: day.condition === 'sick' ? 'Recovery mode: no penalty, but they still earn XP.' : 'Unfinished quests break the streak and bring a penalty tomorrow.',
      go: 'quests',
      warn: day.condition !== 'sick',
    })
  }

  if (r.builtIn.habits && mins >= 20 * 60) {
    const open = habitsFor(state.habits, today).filter((h) => !isDone(state.habits, h.id, today))
    if (open.length) out.push({ id: 'b:habits', title: `${open.length} habit${open.length === 1 ? '' : 's'} left today`, detail: open.map((h) => h.name).slice(0, 3).join(' · '), go: 'habits' })
  }

  if (r.builtIn.bedtime && !state.body.sleepStarted && state.body.targetBed) {
    // Minutes until bedtime, wrapping past midnight (a 12:30 AM bedtime seen at 11:45 PM is 45 min away).
    const until = (minutesOf(state.body.targetBed) - mins + 24 * 60) % (24 * 60)
    if (until <= 60) out.push({ id: 'b:bedtime', title: until <= 5 ? 'Bedtime now' : `Bedtime in ${until} min`, detail: `Target ${timeText(state.body.targetBed)}. Screens down, tap "Going to bed" in BODY.`, go: 'body' })
  }

  if (r.builtIn.bills) {
    for (const b of billsDueSoon(state.money.bills, today, 0)) {
      out.push({ id: `b:bill:${b.bill.id}`, title: `${b.bill.name} ${b.daysLeft < 0 ? 'is overdue' : 'is due today'}`, detail: `$${b.bill.amount.toFixed(2)}`, go: 'money', warn: true })
    }
  }

  if (r.builtIn.journal && mins >= 21 * 60 && !state.journal.entries.some((e) => e.date === today)) {
    out.push({ id: 'b:journal', title: 'No journal entry yet today', detail: 'A few lines is enough.', go: 'journal' })
  }

  if (r.builtIn.backup && r.backupEvery > 0 && state.profile) {
    const since = daysSinceBackup(state, today)
    if (since >= r.backupEvery) {
      out.push({
        id: 'b:backup',
        title: 'Back up your data',
        detail: r.lastBackup ? `Last backup ${since} days ago. Your data lives only on this phone.` : 'No backup yet. Your data lives only on this phone.',
        go: 'backup',
      })
    }
  }

  return out.filter((a) => r.dismissed[a.id] !== today)
}

// ----- Calendar export -----

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')

/**
 * A calendar file for one reminder: a 5-minute event that repeats on its days, with an alert at
 * the start. Opening it on iPhone offers to add it to Calendar, which then notifies on time.
 */
export function icsFor(rem: Reminder, today: string, stamp = new Date()): string {
  // Start on the next scheduled day (today counts).
  let start = today
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, i)
    if (rem.days.includes(parseKey(d).getDay())) {
      start = d
      break
    }
  }
  const [h, m] = rem.time.split(':')
  const date = start.replace(/-/g, '')
  const utc = stamp.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The System//Reminders//EN',
    'BEGIN:VEVENT',
    `UID:${rem.id}@the-system`,
    `DTSTAMP:${utc}`,
    `DTSTART:${date}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`,
    'DURATION:PT5M',
    `RRULE:FREQ=WEEKLY;BYDAY=${[...rem.days].sort().map((d) => ICS_DAYS[d]).join(',')}`,
    `SUMMARY:${icsText(rem.title)}`,
    'DESCRIPTION:From The System',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(rem.title)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}
