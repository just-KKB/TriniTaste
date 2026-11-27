// =====================================================================
// useChecklist.js  (FRONTEND) - NEW
// Remembers which items the user has ticked. Used twice on each recipe
// page: once for the steps, once for the ingredients.
//
// The ticks are saved in the browser's localStorage under a "key" that
// includes the user and the recipe, so each recipe (and each user on the
// same computer) has its own list. The data stays on this device only.
//   checked  an object like { 0: true, 2: true } or { "Garlic": true }
//   toggle   tick/untick one item
//   reset    clear every tick
// =====================================================================

import { useEffect, useState } from 'react';

export default function useChecklist(key) {
  const [checked, setChecked] = useState({});

  // Load the saved ticks whenever the key changes (a different recipe).
  // try/catch: reading storage can fail (e.g. private browsing), and the
  // page must keep working with an empty list instead of crashing.
  useEffect(() => {
    try {
      setChecked(JSON.parse(localStorage.getItem(key)) || {});
    } catch {
      setChecked({});
    }
  }, [key]);

  // Update the screen AND save to the browser.
  const save = (next) => {
    setChecked(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage unavailable: the ticks just will not persist */
    }
  };

  const toggle = (id) => save({ ...checked, [id]: !checked[id] });
  const reset = () => save({});

  return { checked, toggle, reset };
}