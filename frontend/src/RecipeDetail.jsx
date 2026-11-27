// =====================================================================
//   - "A little history" panel with a "Did you know?" fun fact
//   - Tick-off boxes on every cooking step (with a progress bar)
//   - "I have this" tick boxes on every ingredient (with a progress bar
//     and a "Still to get" list)
// Still here from before: nutrition, video link, Save button, star rating.
//   GUEST        can read and tick everything, but cannot save or rate.
//   LOGGED-IN    can also Save/Unsave and give a 1-5 star rating.
// =====================================================================

import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './AuthContext.jsx';
import { StarDisplay, StarInput } from './Stars.jsx';
import useChecklist from './useChecklist.js';
import usePageTitle from './usePageTitle.js';


const API = import.meta.env.VITE_API_URL;

// A small progress bar: "3 of 5". role="progressbar" lets screen readers
// announce it, and the text beside it means progress is never shown by
// the bar colour alone.
function Progress({ done, total, label }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="progress-wrap">
      <div className="progress" role="progressbar" aria-label={label}
        aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="progress-text">{done} of {total}</span>
    </div>
  );
}

export default function RecipeDetail() {
  const { id } = useParams();
  const { user } = useAuth(); // null = guest

  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState({ saved: false, myRating: null });
  const [message, setMessage] = useState('');

  // Two checklists. The key includes who is using the site and which
  // recipe it is, so ticks never get mixed up between recipes or users.
  const who = user ? user.user_id : 'guest';
  const stepChecks = useChecklist(`trinitaste:${who}:recipe-${id}:steps`);
  const ingChecks = useChecklist(`trinitaste:${who}:recipe-${id}:ingredients`);

  // Browser tab title (from the earlier step).
  usePageTitle(recipe ? recipe.recipe_name : 'Recipe');

  // Load the recipe (works for guests and users).
  useEffect(() => {
    axios.get(`${API}/api/recipes/${id}`)
      .then((res) => setRecipe(res.data))
      .catch(() => setError('Recipe not found.'));
  }, [id]);

  // Logged-in only: has this user saved it / rated it already?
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
usePageTitle(recipe ? recipe.recipe_name : 'Recipe');

  if (error) return <p>{error}</p>;
  if (!recipe) return <p>Loading...</p>;

  // ---------- Work out the checklist numbers ----------
  const steps = (recipe.instructions || '').split('\n').filter(Boolean);

  // Steps are ticked by position (0, 1, 2...). Count only steps that exist.
  const stepsDone = steps.filter((_, i) => stepChecks.checked[i]).length;
  const allStepsDone = steps.length > 0 && stepsDone === steps.length;

  // Ingredients are ticked by name.
  const ingReady = recipe.ingredients.filter((ing) => ingChecks.checked[ing.ingredient_name]).length;
  const allIngredientsReady = recipe.ingredients.length > 0 && ingReady === recipe.ingredients.length;
  // The unticked ones become the "Still to get" list.
  const stillNeed = recipe.ingredients
    .filter((ing) => !ingChecks.checked[ing.ingredient_name])
    .map((ing) => ing.ingredient_name);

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
        {/* ---------- LEFT COLUMN: history first, then the steps ---------- */}
        <div className="main-col">

          {/* A LITTLE HISTORY (from the recipe page wireframe).
              Only shown when the recipe has history or a fun fact saved. */}
          {(recipe.history || recipe.fun_fact) && (
            <section className="panel history-panel">
              <h3 className="panel-label">A little history</h3>
              {recipe.history && <p>{recipe.history}</p>}
              {recipe.fun_fact && (
                <div className="fun-fact">
                  <strong>Did you know?</strong> {recipe.fun_fact}
                </div>
              )}
            </section>
          )}

          {/* STEP-BY-STEP, each with a tick box */}
          <section className="panel">
            <div className="panel-head">
              <h3>Step-by-step instructions</h3>
              {stepsDone > 0 && (
                <button type="button" className="link-btn reset-btn" onClick={stepChecks.reset}>
                  Reset steps
                </button>
              )}
            </div>
            <Progress done={stepsDone} total={steps.length} label="Steps completed" />

            <ol className="steps">
              {steps.map((s, i) => (
                <li key={i} className={stepChecks.checked[i] ? 'step done' : 'step'}>
                  {/* The whole row is a <label>, so tapping the text ticks the
                      box too. A real checkbox works with keyboards and
                      screen readers. A finished step is also crossed out,
                      so the state is not shown by colour alone. */}
                  <label>
                    <input type="checkbox"
                      checked={!!stepChecks.checked[i]}
                      onChange={() => stepChecks.toggle(i)} />
                    <span>
                      <strong className="step-num">Step {i + 1}</strong>
                      {s}
                    </span>
                  </label>
                </li>
              ))}
            </ol>

            {allStepsDone && (
              <div className="done-box" role="status">
                You finished {recipe.recipe_name}. Enjoy your meal!{' '}
                {user ? 'Do not forget to rate it above.' : 'Log in to rate it and save it to your library.'}
              </div>
            )}
          </section>
        </div>

        {/* ---------- RIGHT COLUMN: ingredients, nutrition, video ---------- */}
        <aside className="panel">
          <div className="panel-head">
            <h3>Ingredients</h3>
            {ingReady > 0 && (
              <button type="button" className="link-btn reset-btn" onClick={ingChecks.reset}>
                Clear
              </button>
            )}
          </div>
          <p className="muted small-note">Tick each ingredient you already have.</p>
          <Progress done={ingReady} total={recipe.ingredients.length} label="Ingredients ready" />

          <ul className="ingredients checklist">
            {recipe.ingredients.map((ing) => {
              const have = !!ingChecks.checked[ing.ingredient_name];
              return (
                <li key={ing.ingredient_name} className={have ? 'have' : ''}>
                  <label>
                    <input type="checkbox" checked={have}
                      onChange={() => ingChecks.toggle(ing.ingredient_name)} />
                    <span>{ing.ingredient_name}</span>
                  </label>
                  <span>{ing.quantity}</span>
                </li>
              );
            })}
          </ul>

          {/* Helpful summary under the list */}
          {allIngredientsReady && (
            <div className="done-box" role="status">You have everything. Time to cook!</div>
          )}
          {ingReady > 0 && !allIngredientsReady && (
            <p className="still-need"><strong>Still to get:</strong> {stillNeed.join(', ')}</p>
          )}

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