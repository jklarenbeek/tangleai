import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateManifest } from '@tangleai/os';
import {
  addDays, checkEvent, createCalendarMessages, emptyCalendar, isoDate, parseDate, seed, weekRange,
} from '@tangleai/os/calendar';
import { calendarModule, calendarMount, memoryCalendar } from '@tangleai/os/calendar-app';
import type { ShippedContext, ShippedMount } from '@tangleai/os/shell';

describe('shared calendar dates', () => {
  it('uses inclusive Monday to Sunday windows across months, years and daylight saving changes', () => {
    assert.deepEqual(weekRange('2027-01-03'), { startDate: '2026-12-28', endDate: '2027-01-03' });
    assert.deepEqual(weekRange('2027-01-04', -1, 2), { startDate: '2026-12-28', endDate: '2027-01-10' });
    assert.deepEqual(weekRange('2026-03-29', 1, 4), { startDate: '2026-03-30', endDate: '2026-04-26' });
    assert.deepEqual(weekRange('2026-10-25'), { startDate: '2026-10-19', endDate: '2026-10-25' });
    assert.equal(addDays('2026-10-25', 1), '2026-10-26');
    assert.equal(addDays('2028-03-01', -1), '2028-02-29');
    assert.equal(isoDate(parseDate('2026-03-29')), '2026-03-29');
    assert.equal(isoDate(new Date(2026, 2, 29, 0, 15)), '2026-03-29');
  });

  it('rejects invented days and partial week counts', () => {
    assert.throws(() => parseDate('2026-02-29'), RangeError);
    assert.throws(() => addDays('2026-02-14', 1.5), RangeError);
    assert.throws(() => weekRange('2026-02-14', -0.5), RangeError);
    assert.throws(() => weekRange('2026-02-14', 0, 0), RangeError);
  });
});

describe('calendar hosts', () => {
  it('accepts a calendar-only header context and still mounts in a desktop', () => {
    type HeaderContext = Pick<ShippedContext, 'locale' | 'setHeader' | 'onHeader' | 'fail'>;
    const mount: (node: HTMLElement, context: HeaderContext) => () => void = calendarMount();
    const shipped: ShippedMount = mount;
    assert.equal(typeof shipped, 'function');
  });

  it('formats numbers in host templates while leaving plural rules and titles to their authors', () => {
    const arabic = createCalendarMessages('ar-EG', {
      'calendar/more': '+{count}', 'calendar/runs-cell': '{count}', 'calendar/hours': '{count}',
      'calendar/skip-months': '{day}', 'calendar/run-summary': '{title} · {count}',
      'calendar/minutes': ({ count }) => typeof count === 'number' ? 'number' : 'string',
    });
    assert.equal(arabic('calendar/more', { count: 4 }), '+٤');
    assert.equal(arabic('calendar/runs-cell', { count: 12 }), '١٢');
    assert.equal(arabic('calendar/hours', { count: 1.5 }), '١٫٥');
    assert.equal(arabic('calendar/skip-months', { day: 31 }), '٣١');
    assert.equal(arabic('calendar/run-summary', { title: 'X-012', count: 7 }), 'X-012 · ٧');
    assert.equal(arabic('calendar/minutes', { count: 30 }), 'number');
    assert.equal(createCalendarMessages('de-DE', { 'calendar/hours': '{count}' })('calendar/hours', { count: 1.5 }), '1,5');
  });

  it('starts empty and notifies only subscribers of the changed calendar', () => {
    const first = memoryCalendar(), other = memoryCalendar();
    assert.deepEqual(first.read().events, []);
    let changes = 0;
    const off = first.subscribe!(() => { changes++; });
    const example = seed(first.read(), '2026-03-29', { translate: createCalendarMessages('nl-NL') });
    first.write!(example);
    assert.equal(changes, 1);
    assert.deepEqual(first.read().events.map(event => event.title), ['De week plannen', 'Lunchwandeling']);
    assert.deepEqual(other.read().events, []);
    off();
    first.write!(emptyCalendar());
    assert.equal(changes, 1);
  });

  it('keeps form messages and event identities local to their host', () => {
    const translate = createCalendarMessages('nl', { 'calendar/needs-title': 'Titel ontbreekt' });
    assert.deepEqual(checkEvent({ title: '' }, { translate }), { ok: false, error: 'Titel ontbreekt' });
    assert.deepEqual(checkEvent({ title: '' }), { ok: false, error: 'An event needs a title.' });
    const checked = checkEvent({ title: 'Review', date: '2026-03-29', allDay: true }, { createUid: () => 'host-id' });
    assert.ok(checked.ok);
    assert.equal(checked.event.uid, 'host-id');
  });

  it('omits file handling, settings and assistant contracts for read-only rosters', () => {
    for (const options of [{ readOnly: true, source: memoryCalendar() }, { source: { read: emptyCalendar } }]) {
      const { manifest, settings } = calendarModule(options);
      assert.equal(validateManifest(manifest).ok, true);
      assert.equal(settings, undefined);
      assert.equal(manifest.provides, undefined);
      assert.equal(manifest.settings, undefined);
      assert.equal(manifest.opens, undefined);
    }
    const editable = calendarModule();
    assert.equal(validateManifest(editable.manifest).ok, true);
    assert.equal(editable.manifest.provides?.[0].id, 'calendar');
    assert.equal(typeof editable.settings, 'function');
  });
});
