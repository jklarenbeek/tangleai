/** The Calendar's English and Dutch sentences. Other hosts supply their own
 * catalogue or a translator. No mount changes the language of another one. */
import { compileMessageCatalog } from '@jarenjs/core/message';

export const calendarTitle = { en: 'Calendar', nl: 'Agenda' };

export const calendarMessagesEn = {
  'calendar/repeat-none': 'Does not repeat', // Calendar editor: repeat menu option for a single event
  'calendar/repeat-daily': 'Every day', // Calendar editor and agenda: the event repeats daily
  'calendar/repeat-weekdays': 'Every weekday', // Calendar editor and agenda: the event repeats Monday to Friday
  'calendar/repeat-weekly': 'Every week', // Calendar editor and agenda: the event repeats weekly
  'calendar/repeat-monthly': 'Every month', // Calendar editor and agenda: the event repeats monthly
  'calendar/repeat-yearly': 'Every year', // Calendar editor and agenda: the event repeats yearly
  // Calendar month: the last line of a day cell when it holds more events than fit
  'calendar/more': (p: { count: number }) => `+${p.count} more`,
  'calendar/nothing-planned': 'Nothing planned. Add an event, or find a free time below.', // Calendar day panel: the selected day has no events
  'calendar/all-day': 'All day', // Calendar day panel and editor: an event without times
  'calendar/edit': 'Edit', // Calendar day panel: link that opens an event in the editor
  'calendar/skip-day': 'Skip this day', // Calendar day panel: link that skips one day of a repeating event
  'calendar/delete-all': 'Delete all', // Calendar day panel: link that deletes every day of a repeating event
  'calendar/delete': 'Delete', // Calendar day panel and editor: link that deletes an event
  'calendar/find': 'Find a time', // Calendar day panel: heading of the free-time finder
  'calendar/length': 'Length', // Calendar finder: accessible name of the meeting length choices
  // Calendar finder: a length in minutes, on a choice button
  'calendar/minutes': (p: { count: number }) => `${p.count} min`,
  // Calendar finder: a length in hours (1, 1.5, 2), on a choice button
  'calendar/hours': (p: { count: number }) => `${p.count} h`.replace('.5 h', '½ h'),
  'calendar/within-hours': 'Within your working hours, {start}–{end} on {days}, over the next 7 days.', // Calendar finder: where it searches; {start} and {end} are times, {days} a list of weekdays
  'calendar/search': 'Search', // Calendar finder: button that searches free time
  'calendar/no-free-time': 'No free time of that length in your working hours this week.', // Calendar finder: nothing was found
  'calendar/what': 'What is it?', // Calendar editor: placeholder of the event's title field
  'calendar/title-field': 'Title', // Calendar editor: accessible name of the event's title field
  'calendar/date': 'Date', // Calendar editor: accessible name of the date field
  'calendar/starts': 'Starts', // Calendar editor and its Settings: the start time field
  'calendar/ends': 'Ends', // Calendar editor and its Settings: the end time field
  'calendar/repeat': 'Repeat', // Calendar editor: accessible name of the repeat menu
  'calendar/colour': 'Colour', // Calendar editor: accessible name of the colour choices
  'calendar/colour-teal': 'teal', // Calendar editor: accessible name of the teal colour swatch
  'calendar/colour-blue': 'blue', // Calendar editor: accessible name of the blue colour swatch
  'calendar/colour-violet': 'violet', // Calendar editor: accessible name of the violet colour swatch
  'calendar/colour-rose': 'rose', // Calendar editor: accessible name of the rose (pink) colour swatch
  'calendar/colour-amber': 'amber', // Calendar editor: accessible name of the amber colour swatch
  'calendar/colour-slate': 'slate', // Calendar editor: accessible name of the slate (grey) colour swatch
  'calendar/notes': 'Notes', // Calendar editor: placeholder and accessible name of the notes field
  'calendar/new-event': 'New event', // Calendar header button, and the editor's heading for a new event
  'calendar/edit-event': 'Edit event', // Calendar editor: heading while an existing event is edited
  'calendar/save': 'Save', // Calendar editor: button that saves the event
  'calendar/cancel': 'Cancel', // Calendar editor: button that closes the editor without saving
  'calendar/previous-month': 'Previous month', // Calendar header: button that shows the month before
  'calendar/next-month': 'Next month', // Calendar header: button that shows the month after
  'calendar/today': 'Today', // Calendar header: button that returns to today
  'calendar/menu': 'Calendar menu', // Calendar header: accessible name of the menu
  'calendar/export': 'Export .ics', // Calendar menu: saves the calendar as an iCalendar (.ics) file
  'calendar/export-runs': 'Export upcoming runs (.ics)', // Calendar menu: saves the background work's runs of the next 30 days as an iCalendar (.ics) file, titles and times only
  'calendar/show-runs': 'Show background work', // Calendar menu and Calendar settings: whether the background work's upcoming runs are drawn in the Calendar
  'calendar/runs-title': 'Background work', // Calendar: heading of the selected day's background runs
  'calendar/run-of-product': '{product}: {title}', // Calendar: a background run named with its product when a host runs several; {product} and {title} are titles
  'calendar/runs-cell': '{count} in the background', // Calendar month cell: several background runs on a day; {count} is how many lines
  'calendar/run-summary': '{title}: {count} runs', // Calendar: a schedule that runs more often than daily, as one line a day; {title} is the job, {count} how many runs that day
  'calendar/run-moved': 'moved by the clock change', // Calendar: a background run the spring clock change moved to a later time
  'calendar/run-repeated': 'in the repeated hour', // Calendar: a background run in the hour the autumn clock change repeats
  'calendar/runs-note': 'Planned by the background work. These runs never count as busy time.', // Calendar: under the selected day's background runs
  'calendar/no-item': 'Calendar has no \'{item}\'', // Calendar: refusal when asked for a header control it does not have
  'calendar/unreadable': '{name} is not a calendar this one can read: {detail}', // Calendar: refusal when a file opened from Files is not iCalendar; {name} is the file
  'calendar/no-events': '{name} holds no event this calendar can keep', // Calendar: refusal when an opened file has no usable event; {name} is the file
  // Calendar editor: hint under the repeat menu for a monthly event on the 29th, 30th or 31st, which months without that day skip
  'calendar/skip-months': (p: { day: number }) => `Months without a ${p.day}${p.day === 31 ? 'st' : 'th'} are skipped.`,
  'calendar/leap-years': 'Repeats only in leap years.', // Calendar editor: hint under the repeat menu for a yearly event on 29 February
  'calendar/needs-title': 'An event needs a title.', // Calendar editor error: the title is empty
  'calendar/date-format': 'The date must be YYYY-MM-DD.', // Calendar error: a date in the wrong form (keep YYYY-MM-DD)
  'calendar/time-format': 'Times must be HH:MM.', // Calendar error: a time in the wrong form (keep HH:MM)
  'calendar/end-after': 'The event must end after it starts.', // Calendar editor error: the end time is not after the start
  'calendar/repeat-unavailable': 'Repeating {repeat} is not available in this calendar engine.', // Calendar error: a repeat this engine cannot expand; {repeat} is its id
  'calendar/untitled': 'Event', // Calendar: the title of an imported event that has none
  'calendar/seed-plan': 'Plan the week', // Calendar: the weekly example event a new calendar starts with
  'calendar/seed-lunch': 'Lunch walk', // Calendar: the weekday example event a new calendar starts with
  'calendar/settings-saved': 'Saved.', // Calendar's Settings section status: the working hours were saved
  'calendar/working-hours': 'Working hours', // Calendar's Settings section: heading
  'calendar/working-hours-lead': '"Find a time" offers free time only within these hours, and never time no hours cover.', // Calendar's Settings section: paragraph under the heading ("Find a time" names the finder)
  'calendar/days': 'Days', // Calendar's Settings section: legend of the working days
  'calendar/day-end-after': 'The day must end after it starts.', // Calendar's Settings section error: the end time is not after the start
} as const;

export type CalendarMessageKey = keyof typeof calendarMessagesEn;
type Params<K extends CalendarMessageKey> = typeof calendarMessagesEn[K] extends (params: infer P) => string ? P : Record<string, string | number>;
export type CalendarTranslate = <K extends CalendarMessageKey>(key: K, params?: Params<K>) => string;
export type CalendarCatalogue = { [K in CalendarMessageKey]?: string | ((params: Params<K>) => string) };

let number: Intl.NumberFormat | undefined;
const num = (value: unknown) => (number ??= new Intl.NumberFormat('nl-NL')).format(typeof value === 'number' ? value : 0);

export const calendarMessagesNl = {
  'calendar/repeat-none': 'Niet herhalen',
  'calendar/repeat-daily': 'Elke dag',
  'calendar/repeat-weekdays': 'Elke werkdag',
  'calendar/repeat-weekly': 'Elke week',
  'calendar/repeat-monthly': 'Elke maand',
  'calendar/repeat-yearly': 'Elk jaar',
  'calendar/more': (p: { count: number }) => `+${num(p.count)} meer`,
  'calendar/nothing-planned': 'Niets gepland. Voeg een afspraak toe, of zoek hieronder een vrij moment.',
  'calendar/all-day': 'Hele dag',
  'calendar/edit': 'Bewerken',
  'calendar/skip-day': 'Deze dag overslaan',
  'calendar/delete-all': 'Alles verwijderen',
  'calendar/delete': 'Verwijderen',
  'calendar/find': 'Een tijd zoeken',
  'calendar/length': 'Duur',
  'calendar/minutes': (p: { count: number }) => `${num(p.count)} min`,
  'calendar/hours': (p: { count: number }) => `${num(p.count).replace(/,5$/, '½')} uur`,
  'calendar/within-hours': 'Binnen uw werktijden ({days}, {start}–{end}), in de komende 7 dagen.',
  'calendar/search': 'Zoeken',
  'calendar/no-free-time': 'Deze week is er binnen uw werktijden geen vrije tijd van die duur.',
  'calendar/what': 'Wat is het?',
  'calendar/title-field': 'Titel',
  'calendar/date': 'Datum',
  'calendar/starts': 'Begint',
  'calendar/ends': 'Eindigt',
  'calendar/repeat': 'Herhalen',
  'calendar/colour': 'Kleur',
  'calendar/colour-teal': 'groenblauw',
  'calendar/colour-blue': 'blauw',
  'calendar/colour-violet': 'violet',
  'calendar/colour-rose': 'roze',
  'calendar/colour-amber': 'amber',
  'calendar/colour-slate': 'leigrijs',
  'calendar/notes': 'Notities',
  'calendar/new-event': 'Nieuwe afspraak',
  'calendar/edit-event': 'Afspraak bewerken',
  'calendar/save': 'Opslaan',
  'calendar/cancel': 'Annuleren',
  'calendar/previous-month': 'Vorige maand',
  'calendar/next-month': 'Volgende maand',
  'calendar/today': 'Vandaag',
  'calendar/menu': 'Menu van Agenda',
  'calendar/export': '.ics exporteren',
  'calendar/export-runs': 'Komende uitvoeringen exporteren (.ics)',
  'calendar/show-runs': 'Achtergrondwerk tonen',
  'calendar/runs-title': 'Achtergrondwerk',
  'calendar/run-of-product': '{product}: {title}',
  'calendar/runs-cell': '{count} op de achtergrond',
  'calendar/run-summary': '{title}: {count} keer',
  'calendar/run-moved': 'verschoven door de klokwijziging',
  'calendar/run-repeated': 'in het herhaalde uur',
  'calendar/runs-note': 'Gepland door het achtergrondwerk. Deze uitvoeringen tellen nooit als bezette tijd.',
  'calendar/no-item': 'Agenda heeft geen ‘{item}’',
  'calendar/unreadable': '{name} is geen agenda die deze agenda kan lezen: {detail}',
  'calendar/no-events': '{name} bevat geen afspraak die deze agenda kan bewaren',
  'calendar/skip-months': (p: { day: number }) => `Maanden zonder een ${num(p.day)}e dag worden overgeslagen.`,
  'calendar/leap-years': 'Wordt alleen in schrikkeljaren herhaald.',
  'calendar/needs-title': 'Een afspraak heeft een titel nodig.',
  'calendar/date-format': 'De datum moet de vorm YYYY-MM-DD hebben.',
  'calendar/time-format': 'Tijden moeten de vorm HH:MM hebben.',
  'calendar/end-after': 'De afspraak moet eindigen nadat ze begint.',
  'calendar/repeat-unavailable': 'Herhaling {repeat} is niet beschikbaar in deze agenda-engine.',
  'calendar/untitled': 'Afspraak',
  'calendar/seed-plan': 'De week plannen',
  'calendar/seed-lunch': 'Lunchwandeling',
  'calendar/settings-saved': 'Opgeslagen.',
  'calendar/working-hours': 'Werktijden',
  'calendar/working-hours-lead': '‘Een tijd zoeken’ biedt alleen vrije tijd binnen deze uren aan, en nooit tijd die door geen enkele werktijd wordt gedekt.',
  'calendar/days': 'Dagen',
  'calendar/day-end-after': 'De dag moet eindigen nadat hij begint.',
} as const satisfies Required<CalendarCatalogue>;

/** Compile the supplied pack over the requested language's built-in sentences. */
export function createCalendarMessages(locale = 'en', messages?: CalendarCatalogue): CalendarTranslate {
  const defaults = locale.split('-')[0].toLowerCase() === 'nl' ? calendarMessagesNl : calendarMessagesEn;
  const entries = { ...defaults, ...messages };
  const compiled = compileMessageCatalog(entries as Record<string, string | ((params: any) => string)>);
  const number = new Intl.NumberFormat(locale).format;
  return (key, params) => {
    // Text templates need display values. Plural and ordinal functions use the original numbers.
    if (typeof entries[key] === 'string' && params && typeof params === 'object') {
      if ('count' in params && typeof params.count === 'number') return compiled[key]({ ...params, count: number(params.count) });
      if ('day' in params && typeof params.day === 'number') return compiled[key]({ ...params, day: number(params.day) });
    }
    return compiled[key](params ?? {});
  };
}

let english: CalendarTranslate | undefined;
export const calendarEnglish: CalendarTranslate = (key, params) => (english ??= createCalendarMessages())(key, params);
