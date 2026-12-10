/** Browser-only fixture for repeatable desktop interaction measurements. */
import { createKernel } from '../../components/os/src/index.ts';
import { mountDesktop, type ShippedMount } from '../../components/os/src/shell.ts';

const root = document.querySelector<HTMLElement>('#desktop')!;
const kernel = createKernel();
const count = Number(new URLSearchParams(location.search).get('windows') ?? 1);
const shipped: Record<string, ShippedMount> = {};
let mounts = 0, unmounts = 0;
for (let i = 0; i < count; i++) {
  const id = `screen-${i}`;
  const result = kernel.install({ $module: '0.1', id, version: '1.0.0', title: { en: `Screen ${i + 1}` },
    icon: { glyph: 'records', hue: 40 + i * 10 }, host: { kind: 'shipped', mount: id },
    window: { singleton: true, width: 420, height: 300 } }, 'shipped');
  if (!result.ok) throw new Error(JSON.stringify(result));
  shipped[id] = node => {
    mounts++;
    const input = document.createElement('input'); input.value = 'Retained draft'; input.setAttribute('aria-label', 'Draft');
    node.append(input); return () => { unmounts++; };
  };
}
const desktop = mountDesktop(root, { kernel, shipped, windows: { whole: true }, tray: { mail: false, theme: false } });
const ids = Array.from({ length: count }, (_, i) => desktop.open(`screen-${i}`, undefined, { x: 25 + i * 12, y: 25 + i * 10 })!);
let events = 0;
desktop.subscribe(() => { events++; });
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
const assert = (value: unknown, message: string) => { if (!value) throw new Error(message); };
const target = ids.at(-1)!;
const element = root.querySelector<HTMLElement>(`.tos-window[data-window="${target}"]`) ?? [...root.querySelectorAll<HTMLElement>('.tos-window')].at(-1)!;

async function measure(kind: 'move' | 'resize' | 'focus', steps = 80) {
  desktop.move(target, 240, 160); desktop.focus(target);
  await Promise.all(root.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {})));
  await frame(); await frame();
  const before = desktop.state().windows.find(window => window.id === target)!;
  const draft = element.querySelector<HTMLInputElement>('input')!;
  const untouched = [...root.querySelectorAll('.tos-window')].filter(node => node !== element);
  const bodyNodes = untouched.map(node => node.querySelector('input'));
  let mutations = 0, unrelated = 0;
  const observer = new MutationObserver(records => {
    mutations += records.length;
    unrelated += records.filter(record => untouched.some(node => node === record.target || node.contains(record.target))).length;
  });
  observer.observe(root.querySelector('.tos-windows')!, { attributes: true, childList: true, subtree: true, characterData: true });
  const durations: number[] = [];
  const started = performance.now(), oldEvents = events;
  if (kind === 'focus') {
    for (let i = 0; i < steps; i++) {
      const start = performance.now(); desktop.focus(ids[i % ids.length]!); durations.push(performance.now() - start);
      await frame();
    }
  } else {
    const handle = element.querySelector<HTMLElement>(kind === 'move' ? '.tos-titlebar' : '.tos-resize[data-edge="se"]')!;
    const rect = handle.getBoundingClientRect(), x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: x, clientY: y }));
    const shield = root.querySelector<HTMLElement>('.tos-shield')!;
    for (let i = 0; i < steps; i++) {
      const delta = i % 2 ? 40 : 20;
      const start = performance.now();
      shield.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: x + delta, clientY: y + delta }));
      durations.push(performance.now() - start);
      await frame();
    }
    shield.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, clientX: x + 40, clientY: y + 40 }));
    assert(shield.hidden, 'The drag shield must be released');
    const after = desktop.state().windows.find(window => window.id === target)!;
    assert(kind === 'move' ? after.rect.x === before.rect.x + 40 && after.rect.y === before.rect.y + 40
      : after.rect.w === before.rect.w + 40 && after.rect.h === before.rect.h + 40, 'The final rectangle must follow the pointer');
    assert(element.style.left === `${after.rect.x}px` && element.style.width === `${after.rect.w}px`, 'The DOM must match the final state');
  }
  await frame();
  observer.disconnect();
  assert(draft === element.querySelector('input') && draft.value === 'Retained draft', 'The active draft must survive');
  assert(untouched.every((node, i) => node.querySelector('input') === bodyNodes[i]), 'Other windows must retain their content nodes');
  assert(mounts === count && unmounts === 0, 'Moving a window must not remount a module');
  return { kind, steps, handlerMs: durations, elapsedMs: performance.now() - started, mutations, unrelatedMutations: unrelated, events: events - oldEvents };
}
const probe = { measure, dispose() { desktop.dispose(); assert(mounts === unmounts, 'Every module must be released'); assert(root.childElementCount === 0, 'The shell must be removed'); } };
Object.assign(window, { desktopBenchmark: probe });
