/**
 * The desktop Calendar in a real browser: an event made in the editor shows in
 * the month and the day, a repeating one fills the weeks, one day of it can be
 * skipped, a monthly series says which months it skips, "find a time" offers
 * free hours, the assistant books through the
 * `calendar` contract, and the calendar downloads as iCalendar. On a phone the
 * month is a grid of dots and the selected day fills the rest of the window.
 */
import { test, expect } from './playwright.mjs';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

test('a calendar inside another window follows its grid direction and localizes the day and overflow', async ({ page }) => {
  // Exercise an embedded read-only roster, independent of the Pages desktop's own language and clock.
  const bundle = execFileSync(process.env.BUN ?? 'bun', ['build', 'components/os/src/calendar-app.ts', '--target=browser', '--format=esm'], { encoding: 'utf8' });
  await page.setContent('<main dir="rtl" style="width: 1040px; height: 720px"></main>');
  await page.addStyleTag({ path: 'components/os/styles/os.css' });
  await page.evaluate(async script => {
    const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
    const { calendarMount, memoryCalendar } = await import(url);
    URL.revokeObjectURL(url);
    const source = memoryCalendar();
    const date = '2026-03-31';
    const events = Array.from({ length: 5 }, (_, i) => ({
      uid: String(i), title: 'X-0' + i, date, allDay: true, repeat: 'none', colour: 'blue', start: '00:00', end: '23:59', exdates: [],
    }));
    source.write({ ...source.read(), events });
    const mount = calendarMount({ source, initialDate: date, readOnly: true, messages: { 'calendar/more': '+{count}' } });
    mount(document.querySelector('main'), { locale: 'ar-EG', fail(error) { throw error; }, setHeader() {}, onHeader() { return () => {}; } });
  }, bundle);
  const day = date => page.locator(`[data-date="${date}"]`);
  const start = day('2026-03-31');
  expect.soft(await start.locator('.cal-num').textContent()).toBe('٣١');
  expect.soft(await start.locator('.cal-more').textContent()).toBe('+٢');
  await start.press('ArrowLeft');
  await expect(day('2026-04-01')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(start).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(day('2026-04-07')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(start).toBeFocused();
  await page.locator('main').evaluate(el => { el.dir = 'ltr'; });
  await page.keyboard.press('ArrowLeft');
  await expect(day('2026-03-30')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(start).toBeFocused();
});

async function calendar(page) {
  await page.addInitScript(() => { localStorage.setItem('tangle-os-welcomed', '1'); localStorage.setItem('tangle-calendar', JSON.stringify({ $calendar: '0.1', events: [], hours: { days: ['mon', 'tue', 'wed', 'thu', 'fri'], start: '09:00', end: '17:00' }, seeded: true })); });
  await page.goto('/');
  await page.waitForFunction(() => window.tangleOs);
  await page.evaluate(() => window.tangleOs.desktop.open('calendar'));
  return page.locator('.tos-window[data-module="calendar"]');
}

test('on a phone the month is a grid of dots, the header names it short, and the day fills the rest of the window', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => { localStorage.setItem('tangle-os-welcomed', '1'); });
  await page.goto('/');
  await page.waitForFunction(() => window.tangleOs);
  await page.evaluate(() => window.tangleOs.desktop.open('calendar'));
  const cal = page.locator('.tos-window[data-module="calendar"]');
  const chip = cal.locator('.cal-chip').first();
  await expect(chip).toBeVisible();
  expect(await chip.evaluate(el => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(el).fontSize]; })).toEqual([7, 7, '0px']);
  // every day's number and marks fit its cell
  expect(await cal.locator('.cal-day').evaluateAll(days => days.filter(d => d.scrollHeight > d.clientHeight + 1).length)).toBe(0);
  const short = await page.evaluate(() => new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(new Date()));
  await expect(cal.locator('.tos-titlebar')).toContainText(short);
  const [side, content] = await Promise.all([cal.locator('.cal-side').boundingBox(), cal.locator('.tos-content').boundingBox()]);
  expect(Math.abs((side.y + side.height) - (content.y + content.height)), 'the day reaches the bottom of the window').toBeLessThanOrEqual(2);
  // wide again: the window keeps the place it had on the phone until it is maximized, then it names the month in full
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForFunction(() => window.tangleOs.desktop.state().compact !== true);
  await page.evaluate(() => { const w = window.tangleOs.desktop.state().windows.find(x => x.module === 'calendar'); if (!w.maximized) window.tangleOs.desktop.maximize(w.id); });
  const long = await page.evaluate(() => new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(new Date()));
  await expect(cal.locator('.tos-titlebar')).toContainText(long);
});

test('browsing months keeps one keyboard entry into the grid without changing the agenda', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-12-14T12:00:00Z'));
  const cal = await calendar(page);
  const entry = cal.locator('.cal-day[tabindex="0"]');
  const previous = cal.getByRole('button', { name: 'Previous month' });
  const next = cal.getByRole('button', { name: 'Next month' });
  await expect(entry).toHaveAttribute('data-date', '2026-12-14');
  const agenda = await cal.locator('.cal-side-title').innerText();
  await previous.press('Enter');
  await expect(previous).toBeFocused();
  await expect(cal.locator('.cal-side-title')).toHaveText(agenda);
  await expect(cal.locator('.cal-day[aria-selected="true"]')).toHaveCount(0);
  await expect(entry).toHaveAttribute('data-date', '2026-11-01');
  await next.press('Enter');
  await expect(entry).toHaveAttribute('data-date', '2026-12-14');
  await previous.press('Enter');
  // Follow the actual tab order from the header, without focusing any date by script.
  await cal.locator('.cal').evaluate(el => { el.dir = 'rtl'; });
  await cal.locator('.tos-close').press('Tab');
  await expect(entry).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(entry).toHaveAttribute('data-date', '2026-11-02');
  await expect(entry).toBeFocused();
  await expect(entry).toHaveAttribute('aria-selected', 'true');
});

test('an event made in the editor repeats, skips a day, and is booked and read through the contract', async ({ page }) => {
  const cal = await calendar(page);
  const day = await cal.locator('.cal-day:not(.is-outside)').nth(9).getAttribute('data-date');
  await cal.locator(`[data-date="${day}"]`).click();
  await cal.getByRole('button', { name: 'New event' }).click();
  await cal.getByLabel('Title').fill('Team sync');
  await cal.getByLabel('Starts').fill('10:00');
  await cal.getByLabel('Ends').fill('10:30');
  await cal.getByLabel('Repeat').selectOption('weekly');
  await cal.locator('.cal-editor').getByRole('button', { name: 'Save' }).click();
  await expect(cal.locator(`[data-date="${day}"] .cal-chip`, { hasText: 'Team sync' })).toBeVisible();
  expect(await cal.locator('.cal-chip', { hasText: 'Team sync' }).count()).toBeGreaterThanOrEqual(3);
  await expect(cal.locator('.cal-item', { hasText: 'Team sync' })).toContainText('Every week');

  // skip this one day of the series
  const before = await cal.locator('.cal-chip', { hasText: 'Team sync' }).count();
  await cal.locator('.cal-item', { hasText: 'Team sync' }).getByRole('button', { name: 'Skip this day' }).click();
  await expect(cal.locator(`[data-date="${day}"] .cal-chip`, { hasText: 'Team sync' })).toHaveCount(0);
  await expect(cal.locator('.cal-chip', { hasText: 'Team sync' })).toHaveCount(before - 1);

  // the assistant's view: the calendar is a contract like any other service
  const tools = await page.evaluate(() => window.tangleOs.kernel.tools().list().map(t => t.name).filter(n => n.startsWith('calendar')).sort());
  expect(tools).toEqual(['calendar__calendar_add', 'calendar__calendar_agenda', 'calendar__calendar_free']);
  const booked = await page.evaluate((date) => window.tangleOs.kernel.call('assistant', 'calendar', 'calendar.add', { title: 'Dentist', date, start: '15:00', end: '15:45' }), day);
  expect(booked.ok).toBe(true);
  await expect(cal.locator(`[data-date="${day}"] .cal-chip`, { hasText: 'Dentist' })).toBeVisible();
  const refused = await page.evaluate(() => window.tangleOs.kernel.call('assistant', 'calendar', 'calendar.add', { title: 'x', date: 'tomorrow' }));
  expect(refused.ok).toBe(false);
  const agenda = await page.evaluate((date) => window.tangleOs.kernel.call('assistant', 'calendar', 'calendar.agenda', { from: date, days: 1 }), day);
  expect(agenda.value.map(e => e.title)).toEqual(['Dentist']);
});

test('a calendar settings refresh preserves the title, notes and focus of an unsaved event', async ({ page }) => {
  const cal = await calendar(page);
  await cal.getByRole('button', { name: 'New event' }).click();
  await cal.getByLabel('Title').fill('Stocktake');
  const notes = cal.getByLabel('Notes');
  await notes.fill('Count the front display first');
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('tangle-calendar'));
    saved.hours.start = '08:30';
    localStorage.setItem('tangle-calendar', JSON.stringify(saved));
    window.dispatchEvent(new Event('tangle-calendar-changed'));
  });
  await expect(cal.getByLabel('Title')).toHaveValue('Stocktake');
  await expect(notes).toHaveValue('Count the front display first');
  await expect(notes).toBeFocused();
  const date = await cal.getByLabel('Date').inputValue();
  const next = cal.getByRole('button', { name: 'Next month' });
  await next.press('Enter');
  await next.press('Enter');
  await expect(cal.locator('.cal-day[tabindex="0"]')).toHaveCount(1);
  await expect(cal.getByLabel('Date')).toHaveValue(date);
  await expect(cal.getByLabel('Title')).toHaveValue('Stocktake');
  await expect(notes).toHaveValue('Count the front display first');
  await cal.locator('.cal-editor').getByRole('button', { name: 'Save' }).click();
  await expect(cal.locator('.cal-item-title')).toContainText('Stocktake');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tangle-calendar')).hours.start)).toBe('08:30');
});

test('find a time offers free hours, and a slot opens the editor filled in', async ({ page }) => {
  const cal = await calendar(page);
  await cal.locator('.cal-segment').getByRole('radio', { name: '30 min' }).click();
  await cal.locator('.cal-find').getByRole('button', { name: 'Search' }).click();
  const slots = cal.locator('.cal-slot');
  await expect(slots.first()).toBeVisible();
  await slots.first().click();
  await expect(cal.locator('.cal-editor')).toBeVisible();
  const [start, end] = await Promise.all([cal.getByLabel('Starts').inputValue(), cal.getByLabel('Ends').inputValue()]);
  const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  expect(minutes(end) - minutes(start)).toBe(30);
  expect(start >= '09:00' && end <= '17:00').toBe(true);
});

test('the calendar downloads as iCalendar', async ({ page }) => {
  const cal = await calendar(page);
  await page.evaluate(() => window.tangleOs.kernel.call('assistant', 'calendar', 'calendar.add', { title: 'Weekly review', date: '2026-11-20', start: '16:00', end: '16:30', repeat: 'weekly' }));
  const downloading = page.waitForEvent('download');
  // Export lives in the calendar's menu in the window's header bar
  await cal.getByRole('button', { name: 'Calendar menu' }).click();
  await page.getByRole('menuitem', { name: 'Export .ics' }).click();
  const text = await readFile(await (await downloading).path(), 'utf8');
  expect(text).toContain('BEGIN:VCALENDAR');
  expect(text).toContain('SUMMARY:Weekly review');
  expect(text).toContain('RRULE:FREQ=WEEKLY');
});

test('a monthly series on the 31st says which months it skips', async ({ page }) => {
  const cal = await calendar(page);
  await cal.getByRole('button', { name: 'New event' }).click();
  await cal.getByLabel('Title').fill('Rent');
  await cal.getByLabel('Date').fill('2027-01-31');
  const hint = cal.locator('.cal-hint');
  await expect(hint).toBeHidden();
  await cal.getByLabel('Repeat').selectOption('monthly');
  await expect(hint).toHaveText('Months without a 31st are skipped.');
  await cal.locator('.cal-editor').getByRole('button', { name: 'Save' }).click();
  const march = await page.evaluate(() => window.tangleOs.kernel.call('assistant', 'calendar', 'calendar.agenda', { from: '2027-02-01', days: 59 }));
  expect(march.value.map(e => e.date)).toEqual(['2027-03-31']);
});

test('an iCalendar file in Files opens in Calendar and its events join the month', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('tangle-os-welcomed', '1'); localStorage.setItem('tangle-calendar', JSON.stringify({ $calendar: '0.1', events: [], hours: { days: ['mon', 'tue', 'wed', 'thu', 'fri'], start: '09:00', end: '17:00' }, seeded: true })); });
  await page.goto('/');
  await page.waitForFunction(() => window.tangleOs);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//test//test//EN', 'BEGIN:VEVENT', 'UID:review-1', 'DTSTAMP:20260101T000000Z',
    'DTSTART:20270114T140000', 'DTEND:20270114T150000', 'SUMMARY:Quarterly review', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  await page.evaluate(async (text) => {
    const kernel = window.tangleOs.kernel;
    const top = await kernel.call('shell', 'tangle_os_files_browser', 'files.list', { folder: null });
    for (const e of top.value.entries.filter(e => e.name === 'review.ics')) await kernel.call('shell', 'tangle_os_files_browser', 'files.delete', { id: e.id });
    await kernel.call('shell', 'tangle_os_files_browser', 'files.write', { name: 'review.ics', data: btoa(text), type: 'text/calendar' });
    window.tangleOs.desktop.open('files');
  }, ics);
  const files = page.locator('.tos-window[data-module="files"]');
  await files.locator('.tos-files-entry', { hasText: 'review.ics' }).click();
  await files.locator('.tos-files-actions').getByRole('button', { name: 'Open in Calendar' }).click();
  const cal = page.locator('.tos-window[data-module="calendar"]');
  await expect(cal.locator('[data-date="2027-01-14"] .cal-chip', { hasText: 'Quarterly review' })).toBeVisible();
});
