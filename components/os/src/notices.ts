/**
 * A host's own word to the person, over the whole desktop: "an application
 * did not start", "your session ends in five minutes". Each notice is quiet
 * (`status`, read when the screen reader is free) or urgent (`alert`, read at
 * once), carries a title, an optional body, up to two actions and a Dismiss,
 * and stacks with the desktop's other notices in the column under the title
 * bar of a maximized window, so it covers no window's controls and not the
 * dock. Nothing here takes focus; Escape on a notice dismisses it.
 *
 * Opt-in: a desktop that never imports this entry carries none of it.
 */
import { createOsMessages, type OsCatalogue } from './messages.ts';

export type HostNoticeAction = { label: string, run: () => unknown, /** Keep the notice after the action ran (default: it goes). */ keep?: boolean };
export type HostNotice = {
  /** `status` (the default) is read when the screen reader is free; `alert` at once. */
  tone?: 'status' | 'alert',
  title: string,
  body?: string,
  /** At most two. */
  actions?: HostNoticeAction[],
  /** Whether the person can dismiss it (default true): a notice that must be answered offers only its actions. */
  dismissible?: boolean,
  /** A quiet notice may go by itself after this long, never while the pointer or focus is on it; an alert stays. */
  timeoutMs?: number,
  /** Told when the notice goes: the person dismissed it, an action took it, it timed out, or the host took it away. */
  onClose?: (reason: 'dismissed' | 'action' | 'timeout' | 'host') => void,
};
export type HostNoticeHandle = {
  /** Change the words of a standing notice (a countdown, say); a tone does not change. */
  update(next: { title?: string, body?: string }): void,
  close(): void,
};

const text = (value: unknown, max: number, what: string) => {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`a host notice's ${what} is a non-empty string`);
  if (value.length > max) throw new TypeError(`a host notice's ${what} is at most ${max} characters`);
  return value.trim();
};

/**
 * Host notices on a desktop `mountDesktop` drew into `node`. `messages` is
 * the desktop's own catalogue, for the Dismiss button's name.
 */
export function hostNotices(node: HTMLElement, options: { messages?: Partial<OsCatalogue> } = {}) {
  const doc = node.ownerDocument, win: any = doc.defaultView;
  const t = createOsMessages(options.messages);
  const column = node.querySelector<HTMLElement>(':scope > .tos-toasts');
  if (!column) throw new TypeError('hostNotices needs the node a desktop was mounted into');
  // the column is a polite live region for the desktop's notices, so a quiet notice added to it is read when the reader is
  // free; alerts go into an assertive region of their own, there from the start, so each is read once and at once
  const urgent = doc.createElement('div'); urgent.className = 'tos-host-notices'; urgent.setAttribute('aria-live', 'assertive');
  const quiet = doc.createElement('div'); quiet.className = 'tos-host-notices';
  column.prepend(urgent, quiet);
  const open = new Set<() => void>();

  function show(notice: HostNotice): HostNoticeHandle {
    const tone = notice.tone ?? 'status';
    if (tone !== 'status' && tone !== 'alert') throw new TypeError(`a host notice's tone is 'status' or 'alert', not '${tone}'`);
    let title = text(notice.title, 200, 'title');
    let body = notice.body === undefined ? undefined : text(notice.body, 1000, 'body');
    const actions = notice.actions ?? [];
    if (!Array.isArray(actions) || actions.length > 2) throw new TypeError('a host notice carries at most two actions');
    for (const action of actions) { text(action?.label, 60, 'action label'); if (typeof action.run !== 'function') throw new TypeError('a host notice action runs a function'); }
    const dismissible = notice.dismissible !== false;
    if (!dismissible && actions.length === 0) throw new TypeError('a host notice the person cannot dismiss offers an action');

    const el = doc.createElement('div'); el.className = 'tos-toast tos-host-notice'; el.dataset.tone = tone;
    const item = doc.createElement('div'); item.className = 'tos-notice-item';
    const words = doc.createElement('div');
    const heading = doc.createElement('strong');
    const paragraph = doc.createElement('p');
    const draw = () => { heading.textContent = title; paragraph.textContent = body ?? ''; paragraph.hidden = body === undefined; };
    draw();
    words.append(heading, paragraph);
    const buttons = doc.createElement('div'); buttons.className = 'tos-host-notice-actions';
    let closed = false, timer: any;
    const close = (reason: 'dismissed' | 'action' | 'timeout' | 'host') => {
      if (closed) return;
      closed = true; win.clearTimeout(timer); open.delete(hostClose); el.remove();
      try { notice.onClose?.(reason); } catch (error) { win.console?.error?.(error); }
    };
    const hostClose = () => close('host');
    actions.forEach((action, index) => {
      const button = doc.createElement('button'); button.type = 'button';
      button.className = index === 0 ? 'tos-notice-open' : 'tos-button';
      button.textContent = action.label.trim();
      button.addEventListener('click', () => {
        try { action.run(); } catch (error) { win.console?.error?.(error); }
        if (!action.keep) close('action');
      });
      buttons.append(button);
    });
    item.append(doc.createElement('span'), words, buttons);
    if (dismissible) {
      const dismiss = doc.createElement('button'); dismiss.type = 'button'; dismiss.className = 'tos-notice-dismiss'; dismiss.textContent = '×';
      dismiss.setAttribute('aria-label', t('notice/dismiss')); dismiss.title = t('notice/dismiss');
      dismiss.addEventListener('click', () => close('dismissed'));
      item.append(dismiss);
      el.addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.stopPropagation(); close('dismissed'); } });
    }
    el.append(item);
    (tone === 'alert' ? urgent : quiet).prepend(el);
    open.add(hostClose);
    if (tone === 'status' && typeof notice.timeoutMs === 'number' && notice.timeoutMs > 0) {
      const expire = () => {
        if (el.matches(':hover') || el.contains(doc.activeElement)) { timer = win.setTimeout(expire, 2000); return; }
        close('timeout');
      };
      timer = win.setTimeout(expire, notice.timeoutMs);
    }
    return {
      update(next) {
        if (closed) return;
        if (next.title !== undefined) title = text(next.title, 200, 'title');
        if (next.body !== undefined) body = text(next.body, 1000, 'body');
        draw();
      },
      close: hostClose,
    };
  }

  return {
    show,
    /** Take every host notice away. */
    clear() { for (const close of [...open]) close(); },
    dispose() { for (const close of [...open]) close(); urgent.remove(); quiet.remove(); },
  };
}
