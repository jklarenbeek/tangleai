/** Keep the desktop's selected translations on every model operation. */
import { checkEvent as check, importIcal as readIcal, repeatHint as hint, seed as samples,
  type CalendarDocument, type CalendarEvent, type Repeat } from '@tangleai/os/calendar';
import { t } from './i18n.ts';

export * from '@tangleai/os/calendar';
export const checkEvent = (input: Partial<CalendarEvent>) => check(input, { translate: t });
export const importIcal = (text: string) => readIcal(text, { translate: t });
export const repeatHint = (repeat: Repeat, date: string) => hint(repeat, date, t);
export const seed = (doc: CalendarDocument, today: string) => samples(doc, today, { translate: t });
