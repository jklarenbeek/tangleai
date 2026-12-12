/** Pages owns the example calendar, this browser's document and the
 * desktop's active language pack. Other hosts supply their own source. */
import { emptyCalendar, type CalendarDocument } from '@tangleai/os/calendar';
import {
  calendarMount as mount, calendarSettingsMount as settings,
  type CalendarOptions, type CalendarSource,
} from '@tangleai/os/calendar-app';
import type { ShippedMount } from '@tangleai/os/shell';
import { t } from './i18n.ts';

export { CALENDAR_CONTRACT, type CalendarOptions } from '@tangleai/os/calendar-app';

const SLOT = 'tangle-calendar';
const CHANGED = 'tangle-calendar-changed';

function browserCalendar(win: Window): CalendarSource {
  return {
    read() {
      try {
        const value = JSON.parse(win.localStorage.getItem(SLOT) ?? 'null');
        if (value?.$calendar === '0.1') return value as CalendarDocument;
      } catch { /* the browser can refuse storage */ }
      return emptyCalendar();
    },
    write(next) {
      try { win.localStorage.setItem(SLOT, JSON.stringify(next)); }
      catch { return; } // the mounted calendar keeps its own session copy
      win.dispatchEvent(new Event(CHANGED));
    },
    subscribe(refresh) {
      win.addEventListener(CHANGED, refresh);
      return () => win.removeEventListener(CHANGED, refresh);
    },
  };
}

export function calendarMount(options: CalendarOptions = {}): ShippedMount {
  return (node, context) => mount({
    source: browserCalendar(node.ownerDocument.defaultView!), seed: true, translate: t, ...options,
  })(node, context);
}

export function calendarSettingsMount(): ShippedMount {
  return (node, context) => settings({
    source: browserCalendar(node.ownerDocument.defaultView!), translate: t,
  })(node, context);
}
