/**
 * Calculator and Converter: Jaren's multi-mode calculator (`@jarenjs/calc`)
 * as two desktop applications. Calculator opens in its standard mode with
 * scientific, programmer, financial and converter a tab away; Converter is
 * the same component opened in its converter mode alone (units, and currency
 * from live public rates with an offline table to fall back on). Both are
 * `@jarenjs/app` documents the desktop runs; nothing here computes a number.
 * Words come from Jaren's own catalogues in the desktop's language, and the
 * component's dark palette follows the `data-theme` the desktop stamps on
 * its root.
 */
import { createCalcComponent } from '@jarenjs/calc/component';
import { compileMessageCatalog } from '@jarenjs/core/message';
import { nl } from '@jarenjs/locales/nl';
import type { ShippedMount } from './shell.ts';

export type CalculatorOptions = {
  offline?: boolean;
  messagesFor?: (locale: string) => Readonly<Record<string, unknown>> | undefined;
};
let dutch: Readonly<Record<string, unknown>> | undefined;
function messagesFor(locale: string) {
  if (locale.split('-')[0] === 'nl') return dutch ??= compileMessageCatalog(nl);
  return undefined;
}

/** One calculator owned by a host element. Uses only the bundled rates when
 * offline. A multilingual host can supply its compiled Jaren catalogues. */
export function mountCalculator(node: HTMLElement, kind: 'calculator' | 'converter', options: CalculatorOptions & {
  locale?: string, onError?: (error: unknown) => void,
} = {}) {
  node.classList.add('tos-surface', `tos-surface-${kind}`);
  const host = node.ownerDocument.createElement('div');
  host.className = 'tos-calc';
  node.append(host);
  const app = createCalcComponent({
    messages: (options.messagesFor ?? messagesFor)(options.locale ?? 'en'),
    ...(options.offline ? { fetch: async () => { throw new Error('Offline'); } } : {}),
  }).createApp({ node: host, onError: options.onError });
  if (kind === 'converter') app.dispatch('calc/mode', { mode: 'converter' });
  return () => {
    app.destroy();
    host.remove();
    node.classList.remove('tos-surface', `tos-surface-${kind}`);
  };
}

/** The same control in a shipped desktop window. */
export function calcMount(kind: 'calculator' | 'converter', options: CalculatorOptions = {}): ShippedMount {
  return (node, context) => mountCalculator(node, kind, {
    ...options, locale: context.locale, onError: error => context.fail(error),
  });
}
