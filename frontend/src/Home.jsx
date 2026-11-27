// =====================================================================

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import RecipeCard from './RecipeCard.jsx';
import ShiftNotice from './ShiftNotice.jsx';
import { StarDisplay } from './Stars.jsx';
import { useAuth } from './AuthContext.jsx';
import usePageTitle from './usePageTitle.js';


const API = import.meta.env.VITE_API_URL;

// The taste buttons in the dark hero area (from the wireframe).
const TASTE_CHIPS = ['Spicy', 'Curry', 'Seafood', 'Rice Dishes', 'Vegetarian', 'Sunday Lunch', 'Beginner'];
// The category tabs under the hero (from the wireframe).
const TABS = ['All Recipes', 'Rice Dishes', 'Seafood', 'Breads', 'Vegetarian', 'Soups'];

export default function Home() {
  const { user } = useAuth(); // null when a guest

  // Read ?q= and ?category= from the web address.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';

  usePageTitle(q ? `Search: ${q}` : `Category: ${category}`);

  const [recipes, setRecipes] = useState([]);         // main grid
  const [recommended, setRecommended] = useState([]); // logged-in only
  const [topRated, setTopRated] = useState([]);       // "Most Loved"
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // A counter that goes up when the user accepts new tastes. Because the
  // recommendations effect depends on it, they reload automatically.
  const [reloadKey, setReloadKey] = useState(0);

  // Change the category in the URL ('' removes the filter).
  const setCategory = (c) => {
    const next = new URLSearchParams(params);
    if (c) next.set('category', c); else next.delete('category');
    setParams(next);
  };

  // Reload the main grid whenever the search word or category changes.
  useEffect(() => {
    setLoading(true);
    axios.get(`${API}/api/recipes`, { params: { q: q || undefined, category: category || undefined } })
      .then((res) => { setRecipes(res.data); setError(''); })
      .catch(() => setError('Could not load recipes.'))
      .finally(() => setLoading(false));
  }, [q, category]);

  // "Most Loved" is the same for everybody, so load it once.
  useEffect(() => {
    axios.get(`${API}/api/top-rated`).then((res) => setTopRated(res.data)).catch(() => {});
  }, []);

  // Recommendations only exist for logged-in users. Guests get an empty list.
  useEffect(() => {
    if (!user) { setRecommended([]); return; }
    axios.get(`${API}/api/recommendations`)
      .then((res) => setRecommended(res.data))
      .catch(() => setRecommended([]));
  }, [user, reloadKey]);

  const filtering = q || category; // is the user searching or filtering?

  return (
    <>
      {/* ---------- HERO (dark area from the wireframe) ---------- */}
      <section className="hero">
        <p className="hero-label">
          {user ? 'PERSONALISED FOR YOU' : 'WELCOME TO TRINITASTE'}
        </p>
        <h2>{user ? `Welcome back, ${user.username}. What are you cooking today?` : 'What are you cooking today?'}</h2>
        <p>Discover authentic Trinbagonian recipes matched to your taste, dietary needs and skill level</p>

        <p className="hero-label">SELECT YOUR PREFERENCE</p>
        <div className="chips hero-chips">
          {TASTE_CHIPS.map((t) => (
            <button type="button" key={t}
              className={category === t ? 'chip chip-on' : 'chip'}
              aria-pressed={category === t}
              onClick={() => setCategory(category === t ? '' : t)}>
              {t}
            </button>
          ))}
        </div>
        <button type="button" className="hero-btn"
          onClick={() => document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' })}>
          Find my recipes &rarr;
        </button>
      </section>

      {/* ---------- CATEGORY TABS ---------- */}
      <div className="tabs" role="tablist">
        {TABS.map((t) => {
          const value = t === 'All Recipes' ? '' : t;
          return (
            <button type="button" key={t} role="tab"
              className={category === value ? 'tab active' : 'tab'}
              aria-selected={category === value}
              onClick={() => setCategory(value)}>
              {t}
            </button>
          );
        })}
      </div>

      {/* ---------- GUEST BANNER (guests only) ---------- */}
      {!user && (
        <div className="notice">
          <div>
            <strong>You are browsing as a guest.</strong> Create a free account to get
            personalised recommendations, save recipes to your library and rate dishes.
          </div>
          <div className="notice-actions">
            <Link to="/register" className="btn-sm">Sign up</Link>
            <Link to="/login" className="btn-sm btn-outline">Log in</Link>
          </div>
        </div>
      )}

      {/* ---------- ADAPTIVE TASTE-SHIFT NOTICE (logged-in users only) ---------- */}
      {user && !filtering && (
        <ShiftNotice onChanged={() => setReloadKey((k) => k + 1)} />
      )}

      {/* ---------- RECOMMENDED FOR YOU (logged-in users only) ---------- */}
      {user && !filtering && (
        <>
          <div className="section-title">
            <span>Recommended for you</span>
            <Link to="/for-you">See all</Link>
          </div>
          {recommended.length > 0 ? (
            <div className="grid">
              {recommended.slice(0, 3).map((r) => (
                <RecipeCard key={r.recipe_id} r={r}
                  note={r.matched?.length ? `Because you like ${r.matched.join(', ')}` : null} />
              ))}
            </div>
          ) : (
            <p className="muted">No matches yet. Choose your tastes on your <Link to="/profile"><strong>profile</strong></Link> and your picks will appear here.</p>
          )}
        </>
      )}

      {/* ---------- MOST LOVED (everyone) ---------- */}
      {!filtering && topRated.length > 0 && (
        <>
          <div className="section-title"><span>Most loved</span></div>
          {topRated.map((r) => (
            <Link to={`/recipes/${r.recipe_id}`} className="loved-row" key={r.recipe_id}>
              <div>
                <strong>{r.recipe_name}</strong>
                <div className="muted small">{r.difficulty} &middot; {r.calories != null ? `${r.calories} kcal` : ''}</div>
              </div>
              <StarDisplay value={r.avg_rating} count={r.rating_count} />
            </Link>
          ))}
        </>
      )}

      {/* ---------- ALL RECIPES / SEARCH RESULTS (everyone) ---------- */}
      <div className="section-title" id="results">
        <span>{q ? `Results for "${q}"` : category || 'All recipes'}</span>
        {filtering && <Link to="/">Clear filters</Link>}
      </div>

      {loading && <p>Loading...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && recipes.length === 0 && (
        <p className="muted">No recipes match that search. Try a different word or clear the filters.</p>
      )}

      <div className="grid">
        {recipes.map((r) => <RecipeCard key={r.recipe_id} r={r} />)}
      </div>
    </>
  );
}

