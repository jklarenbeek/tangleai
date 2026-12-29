/** The names the desktop's own applications and the products of a queue go by, in the person's language. */
import type { JobScope } from './jobs.ts';
import type { OsCatalogue } from './messages.ts';

/** An own application's title: always in English, and in the language of the host's messages when it passes them. */
export const ownTitle = (options: { locale?: string, messages?: Partial<OsCatalogue> }) => (en: string, text: string) =>
  ({ en, ...(options.locale && options.locale !== 'en' && options.messages ? { [options.locale]: text } : {}) });

/** A product by its title in the locale, its base language or English, else by its scope. */
export const productTitle = (product: JobScope, locale: string) =>
  product.title[locale] ?? product.title[locale.split('-')[0]] ?? product.title.en ?? product.scope;
