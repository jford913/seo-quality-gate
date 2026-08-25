/**
 * syncBreadcrumbTitle
 * --------------------
 * Keeps the hero breadcrumb mirror in sync with the page title.
 *
 * variant="stable": copies the title's text content only. Never touches
 * the live <title> node.
 *
 * variant="refactored": the CLS-motivated version that deliberately waits
 * until layout has settled, then updates the breadcrumb via direct DOM
 * calls instead of a React re-render. Contains the real bug:
 * `appendChild(titleEl)` MOVES the existing <title> element instead of
 * copying it, because titleEl is a node that already exists in the
 * document. This physically relocates <title> out of <head>.
 *
 * @param {Document} doc
 * @param {Element} breadcrumbEl
 * @param {"stable"|"refactored"} variant
 * @param {string} fallbackText
 */
export function syncBreadcrumbTitle(doc, breadcrumbEl, variant, fallbackText) {
  const titleEl = doc.querySelector("title");

  if (variant === "refactored") {
    breadcrumbEl.innerHTML = "";
    if (titleEl) {
      breadcrumbEl.appendChild(titleEl); // BUG: moves, does not copy
    }
  } else {
    breadcrumbEl.textContent = titleEl ? titleEl.textContent : fallbackText;
  }
}
