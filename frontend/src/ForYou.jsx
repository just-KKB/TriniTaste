// =====================================================================
// The personalised recommendations page. LOGGED-IN ONLY.
// Each card says WHY it was suggested ("Because you like Spicy, Curry"),
// which comes from the "matched" list built by the recommendation
// algorithm in the backend (/api/recommendations).
// =====================================================================

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import RecipeCard from './RecipeCard.jsx';
import usePageTitle from './usePageTitle.js';


const API = import.meta.env.VITE_API_URL;

export default function ForYou() {
    usePageTitle('For You');

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/api/recommendations`)
      .then((res) => setRecipes(res.data))
      .catch(() => setError('Could not load your recommendations.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h2>Recommended for you</h2>
      <p className="muted">
        Matched to the tastes you chose when you signed up. Recipes with the strongest
        match come first, and ties are broken by community rating.
      </p>

      {loading && <p>Loading...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {!loading && !error && recipes.length === 0 && (
        <p className="muted">
          No matches yet. <Link to="/"><strong>Browse recipes</strong></Link>, then save or rate
          a few and your picks will appear here.
        </p>
      )}

      <div className="grid">
        {recipes.map((r) => (
          <RecipeCard key={r.recipe_id} r={r}
            note={r.matched?.length ? `Because you like ${r.matched.join(', ')}` : null} />
        ))}
      </div>
    </>
  );
}