// =====================================================================
// =====================================================================

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './AuthContext.jsx';
import usePageTitle from './usePageTitle.js';



const API = import.meta.env.VITE_API_URL;

const TASTES = ['Spicy', 'Curry', 'Seafood', 'Rice Dishes', 'Vegetarian',
  'Sunday Lunch', 'Beginner', 'Breads', 'Soups', 'Street Food'];

// How each activity type is described in the Recent Activity list.
const VERB = { view: 'Viewed', save: 'Saved', rating: 'Rated' };

export default function Profile() {
  const { user } = useAuth();

  usePageTitle('My Profile');

  // prefs is an object like { Spicy: 90, Curry: 80 }.
  // A taste is "selected" if it appears as a key; the value is its strength.
  const [prefs, setPrefs] = useState({});
  const [activity, setActivity] = useState({ stats: { saved: 0, rated: 0, views: 0 }, recent: [] });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Load the saved tastes and the activity once.
  useEffect(() => {
    axios.get(`${API}/api/me`)
      .then((res) => {
        const map = {};
        res.data.preferences.forEach((p) => { map[p.category] = p.preference_score; });
        setPrefs(map);
      })
      .catch(() => setError('Could not load your preferences.'));

    axios.get(`${API}/api/activity`)
      .then((res) => setActivity(res.data))
      .catch(() => {});
  }, []);

  // Click a taste chip: remove it if selected, otherwise add it at 80.
  const toggle = (taste) => {
    setMessage('');
    setPrefs((prev) => {
      const next = { ...prev };
      if (taste in next) delete next[taste]; else next[taste] = 80;
      return next;
    });
  };

  // Move a strength slider.
  const setStrength = (taste, value) => {
    setMessage('');
    setPrefs((prev) => ({ ...prev, [taste]: Number(value) }));
  };

  // Send the whole profile to the backend.
  const save = async () => {
    setError('');
    setMessage('');
    try {
      const list = Object.entries(prefs).map(([category, score]) => ({ category, score }));
      await axios.put(`${API}/api/preferences`, { preferences: list });
      setMessage('Your preferences were saved. Your recommendations will now reflect them.');
    } catch {
      setError('Could not save your preferences. Please try again.');
    }
  };

  const selected = Object.keys(prefs); // the tastes currently chosen

  return (
    <>
      {/* ---------- TOP: avatar, name and counters ---------- */}
      <div className="profile-top">
        <span className="avatar avatar-lg">{user.username.slice(0, 2).toUpperCase()}</span>
        <div>
          <h2 style={{ margin: 0 }}>{user.username}</h2>
          <span className="muted">{user.email}</span>
        </div>
        <div className="stats">
          <div className="stat"><strong>{activity.stats.saved}</strong>Saved</div>
          <div className="stat"><strong>{activity.stats.rated}</strong>Rated</div>
          <div className="stat"><strong>{activity.stats.views}</strong>Views</div>
        </div>
      </div>

      {/* ---------- TASTE PREFERENCES ---------- */}
      <section className="profile-card">
        <h3>Taste preferences</h3>
        <p className="muted">Choose the tastes you enjoy. These drive your "For You" recommendations.</p>
        <div className="chips">
          {TASTES.map((t) => (
            <button type="button" key={t}
              className={t in prefs ? 'chip chip-on' : 'chip'}
              aria-pressed={t in prefs}
              onClick={() => toggle(t)}>
              {t}
            </button>
          ))}
        </div>

        {/* One slider per selected taste: 10 (a little) to 100 (love it) */}
        {selected.length > 0 && <h4>Preference strength</h4>}
        {selected.map((t) => (
          <div className="strength-row" key={t}>
            <label htmlFor={`s-${t}`}>{t}</label>
            <input id={`s-${t}`} type="range" min="10" max="100" step="10"
              value={prefs[t]} onChange={(e) => setStrength(t, e.target.value)} />
            <span>{prefs[t]}</span>
          </div>
        ))}

        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p role="status"><strong>{message}</strong></p>}
        <button type="button" className="btn" onClick={save}>Save preferences</button>
      </section>

      {/* ---------- RECENT ACTIVITY ---------- */}
      <section className="profile-card">
        <h3>Recent activity</h3>
        {activity.recent.length === 0 ? (
          <p className="muted">
            Nothing yet. <Link to="/"><strong>Browse recipes</strong></Link> and your activity will show here.
          </p>
        ) : (
          <ul className="activity-list">
            {activity.recent.map((a, i) => (
              <li key={i}>
                <span>
                  {VERB[a.activity_type]} <Link to={`/recipes/${a.recipe_id}`}><strong>{a.recipe_name}</strong></Link>
                </span>
                <span className="muted small">{new Date(a.activity_date).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}