// =====================================================================
// usePageTitle.js  (FRONTEND) - NEW
// Sets the browser tab text for the current page.
//   usePageTitle('Pelau')  ->  tab says "Pelau | TriniTaste"
//   usePageTitle('')       ->  tab says the default title
// useEffect runs after the page appears and again whenever the title changes.
// =====================================================================

import { useEffect } from 'react';

const DEFAULT_TITLE = 'TriniTaste | Trinbagonian Recipes';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | TriniTaste` : DEFAULT_TITLE;
  }, [title]);
}