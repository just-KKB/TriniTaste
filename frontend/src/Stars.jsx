// =====================================================================
//   StarDisplay : read-only "★ 4.5 (12)" shown on recipe cards
//   StarInput   : five clickable stars so user can rate and say if recipe is cool for them :)
// =====================================================================

import { useState } from 'react';

// Shows the average rating as a number AND a star symbol. Accessibility factor from report for the people. 
export function StarDisplay({ value, count }) {
  // No ratings yet: say so instead of showing blank. PLEASE REMEMBER
  if (!count) return <span className="stars-none">No ratings yet</span>;
  return (
    <span className="stars" aria-label={`Rated ${value} out of 5 from ${count} ratings`}>
      <span className="star-on">★</span> {value} <span className="count">({count})</span>
    </span>
  );
}

// Five buttons. if mouse hover, it show the preview. 
export function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value || 0; // how many stars to light up

  return (
    <div className="star-input" role="group" aria-label="Rate this recipe"
      onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n}
          className={n <= shown ? 'star-btn on' : 'star-btn'}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          aria-pressed={value === n}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}>
          ★
        </button>
      ))}
    </div>
  );
}