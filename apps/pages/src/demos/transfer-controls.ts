import { exportBrowserData, importBrowserData, validateTransfer, TRANSFER_MEMBERS } from './storage-transfer.ts';
import type { TransferSlots } from './storage-transfer.ts';
import { memberName } from './storage-transfer.ts';
import { t } from '../os/i18n.ts';
/** Browser-only UI. Import closes this host before acquiring the destination ledger lock. */
export function mountTransferControls(node: HTMLElement | null, options: {
  slots: TransferSlots; secrets(): string[]; close(): Promise<unknown> | unknown;
  download(name: string, text: string): unknown; locks?: LockManager; reload(): void;
}) {
  if (!node) return () => {};
  const document = node.ownerDocument, listeners: Array<() => void> = [];
  const listen = (element: HTMLElement, type: string, fn: EventListener) => { element.addEventListener(type, fn); listeners.push(() => element.removeEventListener(type, fn)); };
  const selected = new Map<string, HTMLInputElement>();
  for (const member of TRANSFER_MEMBERS) {
    const label = document.createElement('label'), input = document.createElement('input'); input.type = 'checkbox'; input.checked = true;
    label.append(input, ' ' + memberName(member)); node.append(label); selected.set(member, input);
  }
  const exportButton = document.createElement('button'); exportButton.textContent = t('transfer/export'); node.append(exportButton);
  const fileLabel = document.createElement('label'); fileLabel.textContent = t('transfer/import') + ' ';
  const file = document.createElement('input'); file.type = 'file'; file.accept = '.json'; fileLabel.append(file); node.append(fileLabel);
  const status = document.createElement('p'); status.setAttribute('role', 'status'); node.append(status);
  const reload = document.createElement('button'); reload.textContent = t('transfer/resume'); reload.hidden = true; node.append(reload);
  listen(reload, 'click', () => options.reload());
  listen(exportButton, 'click', () => { try {
    const value = exportBrowserData(options.slots, TRANSFER_MEMBERS.filter(key => selected.get(key)!.checked), options.secrets());
    options.download('tangle-browser-data.json', JSON.stringify(value, null, 2)); status.textContent = t('transfer/exported');
  } catch (error) { status.textContent = error instanceof Error ? error.message : String(error); } });
  let busy = false;
  listen(file, 'change', () => { void (async () => {
    if (busy || !file.files?.[0]) return; busy = true; file.disabled = true;
    try {
      const value = validateTransfer(JSON.parse(await file.files[0].text()), options.secrets());
      if (!options.locks) throw new Error(t('transfer/needs-locks'));
      await options.close(); reload.hidden = false;
      const result = await options.locks.request('ledger-owner:tangle-ai-ledger', { ifAvailable: true }, lock => {
        if (!lock) throw new Error(t('transfer/tab-owns'));
        return options.locks!.request('ledger:tangle-ai-ledger', () => importBrowserData(value, options.slots, options.secrets()));
      });
      status.textContent = t('transfer/imported', { written: result.written.length, unchanged: result.unchanged.length });
    } catch (error) { status.textContent = error instanceof Error ? error.message : String(error); }
    finally { busy = false; file.disabled = false; file.value = ''; }
  })(); });
  return () => { for (const remove of listeners) remove(); node.replaceChildren(); };
}
