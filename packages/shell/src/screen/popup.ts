/** Screen popups remain in the dark visual domain, outside the scaled stage. */
export function getScreenPopupRoot(doc: Document = document): HTMLElement {
  return doc.querySelector<HTMLElement>('[data-screen-popup-root="true"]')
    ?? doc.querySelector<HTMLElement>('[data-shell="screen"]')
    ?? doc.body;
}
