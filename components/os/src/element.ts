/** Make elements of one document: a tag, its class and its text. Text is always set as text, never as markup. */
export const elementsOf = (doc: Document) =>
  <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  };
