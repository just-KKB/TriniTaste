import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './AuthContext.jsx';
import { StarDisplay, StarInput } from './Stars.jsx';

const API = import.meta.env.VITE_API_URL;

export default function RecipeDetail() {
  const { id } = useParams();
  const { user } = useAuth(); // null = guest

  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState('');
  // This user's own relationship with the recipe (logged-in only).
  const [status, setStatus] = useState({ saved: false, myRating: null });
  const [message, setMessage] = useState(''); // feedback line

  // Load the recipe (works for guests and users).
  useEffect(() => {
    axios.get(`${API}/api/recipes/${id}`)
      .then((res) => setRecipe(res.data))
      .catch(() => setError('Recipe not found.'));
  }, [id]);

  // Logged-in only: has this user saved it?
  useEffect(() => {
    if (!user) { setStatus({ saved: false, myRating: null }); return; }
    axios.get(`${API}/api/recipes/${id}/status`)
      .then((res) => setStatus(res.data))
      .catch(() => {});
  }, [id, user]);

  // Save or remove from the library.
  const toggleSave = async () => {
    setMessage('');
    try {
      if (status.saved) {
        await axios.delete(`${API}/api/recipes/${id}/save`);
        setStatus((s) => ({ ...s, saved: false }));
        setMessage('Removed from your library.');
      } else {
        await axios.post(`${API}/api/recipes/${id}/save`);
        setStatus((s) => ({ ...s, saved: true }));
        setMessage('Saved to your library.');
      }
    } catch {
      setMessage('Could not update your library. Please try again.');
    }
  };

  // Send a 1-5 rating; the server replies with the new average.
  const rate = async (n) => {
    setMessage('');
    try {
      const res = await axios.post(`${API}/api/recipes/${id}/rate`, { rating: n });
      setRecipe((r) => ({ ...r, avg_rating: res.data.avg_rating, rating_count: res.data.rating_count }));
      setStatus((s) => ({ ...s, myRating: n }));
      setMessage(`Thanks! You rated this ${n} out of 5.`);
    } catch {
      setMessage('Could not save your rating. Please try again.');
    }
  };

  if (error) return <p>{error}</p>;
  if (!recipe) return <p>Loading...</p>;

  const steps = (recipe.instructions || '').split('\n').filter(Boolean);

  return (
    <div>
      <Link to="/">&larr; Back to recipes</Link>
      <h2>{recipe.recipe_name}</h2>

      <span className="badge">{recipe.difficulty}</span>{' '}
      {recipe.categories.map((c) => (
        <span className="badge tag" key={c}>{c}</span>
      ))}
      <p>{recipe.description}</p>
      <StarDisplay value={recipe.avg_rating} count={recipe.rating_count} />

      {/* ---------- ACTIONS: different for guest and user ---------- */}
      {user ? (
        <div className="action-box">
          <div className="action-row">
            <button type="button" onClick={toggleSave}
              className={status.saved ? 'save-btn saved' : 'save-btn'}
              aria-pressed={status.saved}>
              {status.saved ? '✓ Saved' : '+ Save recipe'}
            </button>
          </div>
          <div>
            <strong>{status.myRating ? 'Your rating' : 'Rate this recipe'}</strong>
            <StarInput value={status.myRating} onChange={rate} />
            {status.myRating && <span className="muted small">You gave {status.myRating} out of 5</span>}
          </div>
          {message && <p className="muted" role="status">{message}</p>}
        </div>
      ) : (
        <div className="action-box guest-box">
          <strong>Want to save or rate this recipe?</strong>
          <p className="muted">Log in or create a free account to build your own recipe library and rate dishes.</p>
          <div className="notice-actions">
            <Link to="/login" className="btn-sm">Log in</Link>
            <Link to="/register" className="btn-sm btn-outline">Sign up</Link>
          </div>
        </div>
      )}

      <div className="detail-layout">
        <section className="panel">
          <h3>Step-by-step instructions</h3>
          <ol>
            {steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </section>

        <aside className="panel">
          <h3>Ingredients</h3>
          <ul className="ingredients">
            {recipe.ingredients.map((ing) => (
              <li key={ing.ingredient_name}>
                <span>{ing.ingredient_name}</span>
                <span>{ing.quantity}</span>
              </li>
            ))}
          </ul>

          {recipe.calories != null && (
            <div className="nutrition">
              <h3>Nutrition per serving</h3>
              <p className="nutrition-note">
                Serves {recipe.servings} &middot; {recipe.serving_size_g} g per serving
              </p>
              <ul className="ingredients">
                <li><strong>Calories</strong><strong>{recipe.calories} kcal</strong></li>
                <li><span>Protein</span><span>{recipe.protein_g} g</span></li>
                <li><span>Carbohydrates</span><span>{recipe.carbs_g} g</span></li>
                <li><span>Fat</span><span>{recipe.fat_g} g</span></li>
                <li><span>Fibre</span><span>{recipe.fibre_g} g</span></li>
                <li><span>Sodium</span><span>{recipe.sodium_mg} mg</span></li>
              </ul>
              <p className="nutrition-note">Values are estimates.</p>
            </div>
          )}

          {recipe.video_link && (
            <a className="video-btn" href={recipe.video_link} target="_blank" rel="noreferrer">
              Watch the tutorial
            </a>
          )}
        </aside>
      </div>
    </div>
  );
}