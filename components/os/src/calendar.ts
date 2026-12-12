/**
 * The calendar's document and its arithmetic, with no DOM: events are plain
 * JSON a person can read and export; Jaren's calendar engine expands their
 * recurrence, keeps their wall-clock times floating, and finds free time
 * from working hours and busy events, never counting unknown time as free.
 */
import {
  compileRecurrence, defineSeries, expandSeries, floatingValue, dateValue, utcValue,
  weeklyPattern, evaluateAvailability, findAvailableSlots,
} from '@jarenjs/core/calendar';
import { createIntlZoneProvider } from '@jarenjs/locales/intl-zones';
import { stringifyIcal, parseIcal } from '@jarenjs/josl/ical';
import { civilFromDays, daysFromCivil, isDateOnlyRFC3339, isoWeekdayFromDays } from '@jarenjs/core/dates';
import { buildFormModel, validateAllFields } from '@jarenjs/forms';
import { calendarEnglish, type CalendarTranslate } from './calendar-messages.ts';

export {
  calendarMessagesEn, calendarMessagesNl, createCalendarMessages,
  type CalendarCatalogue, type CalendarMessageKey, type CalendarTranslate,
} from './calendar-messages.ts';

export type CalendarModelOptions = {
  translate?: CalendarTranslate;
  /** A host-generated event identifier, unique within this calendar. */
  createUid?: () => string;
};

export type Repeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly';
export type Colour = 'teal' | 'blue' | 'violet' | 'rose' | 'amber' | 'slate';
export type CalendarEvent = {
  uid: string; title: string; date: string; start: string; end: string;
  allDay: boolean; repeat: Repeat; colour: Colour; exdates: string[]; notes?: string;
};
export type WorkingHours = { days: ('mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun')[], start: string, end: string };
export type CalendarDocument = { $calendar: '0.1', events: CalendarEvent[], hours: WorkingHours, seeded?: boolean, /** Whether the background work's runs are drawn (default yes). */ background?: boolean };
export type Occurrence = { uid: string, title: string, colour: Colour, allDay: boolean, repeat: Repeat, date: string, start: string, end: string, recurrenceId: string, notes?: string };

export const COLOURS: Colour[] = ['teal', 'blue', 'violet', 'rose', 'amber', 'slate'];
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const RULES: Record<Exclude<Repeat, 'none'>, string> = {
  daily: 'FREQ=DAILY', weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'FREQ=WEEKLY', monthly: 'FREQ=MONTHLY', yearly: 'FREQ=YEARLY',
};

export const emptyCalendar = (): CalendarDocument => ({ $calendar: '0.1', events: [], hours: { days: ['mon', 'tue', 'wed', 'thu', 'fri'], start: '09:00', end: '17:00' } });

function dateString(year: number, month: number, day: number): string {
  if (!Number.isInteger(year) || year < 0 || year > 9999) throw new RangeError('Calendar year out of range');
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The local wall date of an instant, without converting to UTC first. */
export const isoDate = (date: Date) => dateString(date.getFullYear(), date.getMonth() + 1, date.getDate());

/** The browser's local midnight for an ISO date. */
export function parseDate(date: string): Date {
  if (!isDateOnlyRFC3339(date)) throw new RangeError('Invalid calendar date');
  return new Date(date + 'T00:00:00');
}

function dayNumber(date: string) {
  if (!isDateOnlyRFC3339(date)) throw new RangeError('Invalid calendar date');
  const [year, month, day] = date.split('-').map(Number);
  return daysFromCivil(year, month, day);
}

function fromDayNumber(value: number) {
  const { year, month, day } = civilFromDays(value);
  return dateString(year, month, day);
}

/** Whole calendar days, including the dates on which the clocks change. */
export function addDays(date: string, days: number) {
  if (!Number.isSafeInteger(days)) throw new RangeError('Expected a whole number of days');
  return fromDayNumber(dayNumber(date) + days);
}

/** An inclusive Monday–Sunday range. Offset counts individual weeks, even
 * when the returned window contains more than one week. */
export function weekRange(anchor: string, offset = 0, weeks = 1): { startDate: string; endDate: string } {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(weeks) || weeks < 1)
    throw new RangeError('Expected a whole week offset and a positive whole week count');
  const day = dayNumber(anchor);
  const monday = day + 1 - isoWeekdayFromDays(day) + 7 * offset;
  return { startDate: fromDayNumber(monday), endDate: fromDayNumber(monday + 7 * weeks - 1) };
}

/** The same field constraints apply to a form, an import and calendar.add. */
const timeField = { type: 'string', pattern: '^([01][0-9]|2[0-3]):[0-5][0-9]$' };
export const calendarEventSchema = {
  type: 'object', additionalProperties: false, required: ['title', 'date'],
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 200 }, date: { type: 'string', minLength: 10, format: 'date' },
    start: timeField, end: timeField, allDay: { type: 'boolean' },
    repeat: { enum: ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'] },
    notes: { type: 'string', maxLength: 2000 },
  },
};
let eventModel: ReturnType<typeof buildFormModel> | undefined;

/** Which repeat choices the installed engine expands (monthly and yearly arrived later). */
export function supportedRepeats(): Repeat[] {
  const all: Repeat[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'];
  return all.filter(r => {
    if (r === 'none') return true;
    try { compileRecurrence({ dtstart: floatingValue('2026-01-05', '09:00'), duration: 'PT1H', rrule: RULES[r] }); return true; }
    catch { return false; }
  });
}

/** What a repeat skips: a monthly date some months lack, or 29 February outside leap years. */
export function repeatHint(repeat: Repeat, date: string, t: CalendarTranslate = calendarEnglish): string {
  const day = Number(date.slice(8, 10)), monthOfYear = date.slice(5, 7);
  if (repeat === 'monthly' && day >= 29) return t('calendar/skip-months', { day });
  if (repeat === 'yearly' && monthOfYear === '02' && day === 29) return t('calendar/leap-years');
  return '';
}

/** Check and normalise an event a person, the assistant or another module proposes. */
export function checkEvent(input: Partial<CalendarEvent>, options: CalendarModelOptions = {}): { ok: true, event: CalendarEvent } | { ok: false, error: string } {
  const t = options.translate ?? calendarEnglish;
  const title = String(input.title ?? '').trim().slice(0, 200);
  const allDay = input.allDay === true;
  const start = allDay ? '00:00' : String(input.start ?? '');
  const end = allDay ? '23:59' : String(input.end ?? '');
  const repeat = input.repeat ?? 'none';
  const errors = validateAllFields(eventModel ??= buildFormModel(calendarEventSchema), { title, date: input.date, start, end, repeat });
  if (errors['/title']) return { ok: false, error: t('calendar/needs-title') };
  if (errors['/date']) return { ok: false, error: t('calendar/date-format') };
  if (errors['/start'] || errors['/end']) return { ok: false, error: t('calendar/time-format') };
  if (!allDay && end <= start) return { ok: false, error: t('calendar/end-after') };
  if (errors['/repeat'] || !supportedRepeats().includes(repeat)) return { ok: false, error: t('calendar/repeat-unavailable', { repeat }) };
  const colour = COLOURS.includes(input.colour as Colour) ? input.colour as Colour : 'teal';
  const exdates = Array.isArray(input.exdates) ? input.exdates.filter(isDateOnlyRFC3339).slice(0, 500) : [];
  const uid = typeof input.uid === 'string' && /^[a-z0-9-]{4,64}$/.test(input.uid) ? input.uid : options.createUid?.() ?? `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const notes = typeof input.notes === 'string' && input.notes.trim() ? input.notes.trim().slice(0, 2000) : undefined;
  return { ok: true, event: { uid, title, date: String(input.date), start, end, allDay, repeat, colour, exdates, ...(notes ? { notes } : {}) } };
}

/** The Jaren series of one event: a recurrence for its first day, its rule, and the days it skips. */
function seriesOf(event: CalendarEvent) {
  const base = event.allDay
    ? compileRecurrence({ dtstart: dateValue(event.date), duration: 'P1D', ...(event.repeat !== 'none' ? { rrule: RULES[event.repeat] } : {}) } as any)
    : compileRecurrence({ dtstart: floatingValue(event.date, event.start), dtend: floatingValue(event.date, event.end), ...(event.repeat !== 'none' ? { rrule: RULES[event.repeat] } : {}) } as any);
  const exdates = event.exdates.map(d => event.allDay ? dateValue(d) : floatingValue(d, event.start));
  return defineSeries({ uid: event.uid, base, exdates } as any);
}

/** Every occurrence between two dates (end exclusive), in order of start. */
export function occurrences(doc: CalendarDocument, from: string, to: string): Occurrence[] {
  const out: Occurrence[] = [];
  for (const event of doc.events) {
    if (event.repeat === 'none') {
      if (event.date >= from && event.date < to && !event.exdates.includes(event.date))
        out.push({ uid: event.uid, title: event.title, colour: event.colour, allDay: event.allDay, repeat: event.repeat, date: event.date, start: event.start, end: event.end, recurrenceId: event.date, ...(event.notes ? { notes: event.notes } : {}) });
      continue;
    }
    try {
      const expanded: any = expandSeries(seriesOf(event), { horizon: [dateValue(from), dateValue(to)] });
      for (const o of expanded.occurrences ?? []) {
        const date = o.start.date;
        out.push({ uid: event.uid, title: event.title, colour: event.colour, allDay: event.allDay, repeat: event.repeat, date, start: event.allDay ? '00:00' : String(o.start.time).slice(0, 5), end: event.allDay ? '23:59' : String(o.end.time).slice(0, 5), recurrenceId: o.recurrenceId, ...(event.notes ? { notes: event.notes } : {}) });
      }
    } catch { /* an event the engine refuses shows nowhere rather than wrongly */ }
  }
  return out.sort((a, b) => (a.date + (a.allDay ? '' : a.start)).localeCompare(b.date + (b.allDay ? '' : b.start)));
}

let zones: any = null;
const provider = () => (zones ??= createIntlZoneProvider({ revision: 'host' }));
/** The zone data the calendar computes wall-clock times with (a floating schedule's runs too). */
export const calendarZoneProvider = () => provider();
export const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

/**
 * Free time of a length within the working hours of the next days: the
 * hours are the only available time, every event is busy over them, and
 * anything no layer claims stays unknown, so it is never offered.
 */
export function freeSlots(doc: CalendarDocument, options: { minutes: number, days?: number, now?: number, zone?: string, max?: number }) {
  const now = options.now ?? Date.now();
  const days = Math.max(1, Math.min(31, options.days ?? 7));
  const zone = options.zone ?? localZone();
  const fromDate = isoDate(new Date(now)), toDate = addDays(fromDate, days + 1);
  const hours: Record<string, [string, string][]> = {};
  for (const d of doc.hours.days) hours[d] = [[doc.hours.start, doc.hours.end]];
  const busy = occurrences(doc, fromDate, toDate).map(o => o.allDay
    ? dateValue(o.date)
    : { start: floatingValue(o.date, o.start), end: floatingValue(o.date, o.end) });
  const result: any = evaluateAvailability([
    { id: 'hours', priority: 5, mode: 'available', source: 'working-hours', series: weeklyPattern({ days: hours } as any) },
    ...(busy.length ? [{ id: 'events', priority: 1, mode: 'busy', source: 'calendar', spans: busy }] : []),
  ] as any, { horizon: [utcValue(now), utcValue(now + days * 86_400_000)], zone, zoneSource: 'browser', provider: provider(), policy: 'rfc5545' } as any);
  const minutes = Math.max(15, Math.min(480, Math.round(options.minutes)));
  const found: any = findAvailableSlots(result, { duration: `PT${minutes}M`, alignment: 'PT30M', step: 'PT30M' } as any);
  const toMs = (v: any) => typeof v === 'number' ? v : Date.parse(v?.instant ?? v);
  const slots = (found.slots ?? []).map((s: any) => ({ start: toMs(s.start), end: toMs(s.end) }));
  // one offer per hour at most: the next free times, not every half hour
  const offered: { start: number, end: number }[] = [];
  for (const slot of slots) if (!offered.length || slot.start >= offered[offered.length - 1].start + 60 * 60_000) offered.push(slot);
  return offered.slice(0, options.max ?? 6);
}

/** The whole calendar as an iCalendar file. */
export function exportIcal(doc: CalendarDocument, now: () => number = Date.now): string {
  const components = doc.events.map(event => event.repeat === 'none'
    ? { type: 'event', uid: event.uid, summary: event.title, ...(event.notes ? { description: event.notes } : {}),
      start: event.allDay ? dateValue(event.date) : floatingValue(event.date, event.start),
      ...(event.allDay ? { duration: 'P1D' } : { end: floatingValue(event.date, event.end) }) }
    : { type: 'event', series: seriesOf(event), summary: event.title, ...(event.notes ? { description: event.notes } : {}) });
  return stringifyIcal({ prodId: '-//Tangle OS//Calendar//EN', components } as any, { zones: 'utc', provider: provider(), runtime: { now } } as any);
}

/** One upcoming run of the background work, as `scheduledRuns` (`@tangleai/os/jobs-app`) gives it. */
export type BackgroundRun =
  | { type: 'run', at: number, date: string, title: string, scheduleId: string, recurrenceId: string }
  | { type: 'summary', date: string, count: number, title: string, scheduleId: string };

/**
 * The background work's upcoming runs as an iCalendar file: each run its title (SUMMARY), its UTC start (DTSTART) and
 * its identity in its schedule (UID `<schedule>@<recurrence>`); a schedule that runs more often than daily is one
 * all-day event a day with its count. Nothing else of a job leaves: no description, payload, kind or error text.
 */
export function exportRunsIcal(runs: readonly BackgroundRun[], options: { summary: (title: string, count: number) => string, now?: () => number }): string {
  const components = runs.map(run => run.type === 'run'
    ? { type: 'event', uid: `${run.scheduleId}@${run.recurrenceId}`, summary: run.title, start: utcValue(new Date(run.at).toISOString().replace(/\.\d{3}Z$/, 'Z')) }
    : { type: 'event', uid: `${run.scheduleId}@${run.date}`, summary: options.summary(run.title, run.count), start: dateValue(run.date), duration: 'P1D' });
  return stringifyIcal({ prodId: '-//Tangle OS//Background work//EN', components } as any, { zones: 'utc', provider: provider(), runtime: { now: options.now ?? (() => Date.now()) } } as any);
}

/**
 * The events of an iCalendar file this calendar can hold: single events and
 * series that repeat daily, on weekdays, weekly, monthly or yearly, at a wall
 * time or all day. What it cannot hold (another rule, a zone it cannot place)
 * is counted, never changed into something else.
 */
export function importIcal(text: string, options: CalendarModelOptions = {}): { events: CalendarEvent[], skipped: number } {
  const t = options.translate ?? calendarEnglish;
  const { calendar } = parseIcal(text, { provider: provider() } as any) as any;
  const events: CalendarEvent[] = [];
  let skipped = 0;
  const wall = (value: any): { date: string, time?: string } | null => {
    if (!value) return null;
    if (value.kind === 'date' && typeof value.date === 'string') return { date: value.date };
    if (typeof value.date === 'string') return { date: value.date, ...(typeof value.time === 'string' ? { time: value.time.slice(0, 5) } : {}) };
    return null;
  };
  const addMinutes = (date: string, time: string, minutes: number) => {
    const [h, m] = time.split(':').map(Number);
    const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  };
  const minutesOf = (duration: unknown) => { const m = /^PT(?:(\d+)H)?(?:(\d+)M)?$/.exec(String(duration ?? '')); return m ? Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0) : null; };
  const repeatOf = (rrule: any): Repeat | null => {
    if (!rrule) return 'none';
    const keys = Object.keys(rrule).filter(k => k !== 'FREQ' && k !== 'BYDAY');
    if (keys.length) return null;
    const byday = (rrule.BYDAY ?? []).join(',');
    if (rrule.FREQ === 'DAILY' && !byday) return 'daily';
    if (rrule.FREQ === 'WEEKLY' && byday === 'MO,TU,WE,TH,FR') return 'weekdays';
    if (rrule.FREQ === 'WEEKLY' && !byday) return 'weekly';
    if (rrule.FREQ === 'MONTHLY' && !byday) return 'monthly';
    if (rrule.FREQ === 'YEARLY' && !byday) return 'yearly';
    return null;
  };
  for (const c of calendar?.components ?? []) {
    if (c.type !== 'event') continue;
    const base = c.series?.base;
    const start = wall(base ? base.dtstart : c.start);
    const end = wall(base ? base.dtend : c.end);
    const repeat = repeatOf(base?.rrule);
    if (!start || repeat === null || (repeat !== 'none' && !supportedRepeats().includes(repeat))) { skipped++; continue; }
    const allDay = start.time === undefined;
    const minutes = minutesOf(base ? base.duration : c.duration);
    const exdates = (c.series?.exdates ?? []).map((d: any) => wall(d)?.date).filter(Boolean);
    const checked = checkEvent({
      uid: String(c.uid ?? c.series?.uid ?? '').toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 64) || undefined,
      title: String(c.summary ?? t('calendar/untitled')), date: start.date, allDay, repeat, colour: 'blue', exdates,
      ...(allDay ? {} : { start: start.time, end: end?.time && end.date === start.date ? end.time : addMinutes(start.date, start.time!, minutes ?? 60) }),
      ...(c.description ? { notes: String(c.description) } : {}),
    }, options);
    if (checked.ok) events.push(checked.event); else skipped++;
  }
  return { events, skipped };
}

/** A first look that is not empty: two everyday series, removable like any other. */
export function seed(doc: CalendarDocument, today: string, options: CalendarModelOptions = {}): CalendarDocument {
  if (doc.seeded || doc.events.length) return { ...doc, seeded: true };
  const t = options.translate ?? calendarEnglish;
  const { startDate: monday } = weekRange(today);
  const events = [
    checkEvent({ title: t('calendar/seed-plan'), date: monday, start: '09:30', end: '10:00', repeat: 'weekly', colour: 'violet' }, options),
    checkEvent({ title: t('calendar/seed-lunch'), date: monday, start: '12:30', end: '13:00', repeat: 'weekdays', colour: 'teal' }, options),
  ].flatMap(r => r.ok ? [r.event] : []);
  return { ...doc, events, seeded: true };
}
