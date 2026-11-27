// =====================================================================
// The "We noticed your taste preferences are changing" box from the
// home page wireframe. It asks the backend whether the adaptive
// algorithm found a shift. If not, it shows nothing at all.
// The USER stays in control: nothing changes unless they press the button.
// =====================================================================

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './AuthContext.jsx';

const API = import.meta.env.VITE_API_URL;

// onChanged: a function from Home, called after the user accepts so the
// "Recommended for you" list can refresh with the new tastes.
export default function ShiftNotice({ onChanged }) {
  const { user } = useAuth();
  const [shift, setShift] = useState([]); // e.g. [{ category: "Seafood", score: 8 }]
  const [error, setError] = useState('');

  // Ask the backend whenever the logged-in user changes.
  useEffect(() => {
    if (!user) { setShift([]); return; }
    axios.get(`${API}/api/preference-shift`)
      .then((res) => setShift(res.data))
      .catch(() => setShift([]));
  }, [user]);

  // No shift detected: render nothing.
  if (shift.length === 0) return null;

  const names = shift.map((s) => s.category);

  // "Add to my tastes": save them, hide the box, refresh recommendations.
  const accept = async () => {
    try {
      await axios.post(`${API}/api/preference-shift/accept`, { categories: names });
      setShift([]);
      if (onChanged) onChanged();
    } catch {
      setError('Could not update your preferences. Please try again.');
    }
  };

  // "Not now": remember the answer so the box does not return for old activity.
  const dismiss = async () => {
    try {
      await axios.post(`${API}/api/preference-shift/dismiss`);
      setShift([]);
    } catch {
      setError('Something went wrong. Please try again.');
    }
  };

  return (
    <div className="notice shift-notice" role="status">
      <div>
        <strong>We noticed your taste preferences are changing.</strong>{' '}
        You have been exploring more {names.join(', ')} dishes lately.
        Would you like to update your preferences?
        {error && <div className="form-error" role="alert">{error}</div>}
      </div>
      <div className="notice-actions">
        <button type="button" className="btn-sm" onClick={accept}>Add to my tastes</button>
        <button type="button" className="btn-sm btn-outline" onClick={dismiss}>Not now</button>
        <Link to="/profile" className="btn-sm btn-outline">Review all</Link>
      </div>
    </div>
  );
}