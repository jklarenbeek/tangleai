/**
 * Whether this browser's storage stays coherent across tabs under Web Locks, so several Tangle tabs may write the
 * assistant's memory at once. Chromium and Firefox are (the two-tab ledger spec runs them as many writers and every
 * update survives); WebKit is not demonstrated (its localStorage snapshots are kept per process), so there the site
 * elects one writer tab. Every browser on iOS and iPadOS is WebKit, whatever it is called.
 */
export function coherentAcrossTabs(nav: { userAgent: string, platform?: string, maxTouchPoints?: number }): boolean {
  const ua = nav.userAgent;
  const apple = /iPhone|iPad|iPod/.test(ua) || (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1);
  if (apple) return false;
  // Safari and other WebKit browsers name AppleWebKit without a Chromium-family token; Chromium browsers name both
  const webkitOnly = /AppleWebKit\//.test(ua) && !/(Chrome|Chromium|CriOS|Edg|OPR|SamsungBrowser)\//.test(ua);
  return !webkitOnly;
}
