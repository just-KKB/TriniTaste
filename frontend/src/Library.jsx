// =====================================================================
// Shows every recipe the user saved, with counters and a Remove button.
// =====================================================================

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import RecipeCard from './RecipeCard.jsx';
import usePageTitle from './usePageTitle.js';

const API = import.meta.env.VITE_API_URL;



export default function Library() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePageTitle('My Recipe Library');

  // Load the saved recipes once when the page opens.
  useEffect(() => {
    axios.get(`${API}/api/library`)
      .then((res) => setRecipes(res.data))
      .catch(() => setError('Could not load your library.'))
      .finally(() => setLoading(false));
  }, []);

  // Remove from the library, then drop it from the screen straight away.
  const remove = async (id) => {
    try {
      await axios.delete(`${API}/api/recipes/${id}/save`);
      setRecipes((prev) => prev.filter((r) => r.recipe_id !== id));
    } catch {
      setError('Could not remove that recipe. Please try again.');
    }
  };

  // How many of the saved recipes has this user rated?
  const ratedCount = recipes.filter((r) => r.my_rating != null).length;

  return (
    <>
      <div className="library-head">
        <div>
          <h2>My Recipe Library</h2>
          <p className="muted">Your personal collection of saved Trinbagonian recipes</p>
        </div>
        <div className="stats">
          <div className="stat"><strong>{recipes.length}</strong>Saved</div>
          <div className="stat"><strong>{ratedCount}</strong>Rated</div>
        </div>
      </div>

      {loading && <p>Loading...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {!loading && recipes.length === 0 && (
        <p className="muted">
          You have not saved any recipes yet. <Link to="/"><strong>Browse recipes</strong></Link> and
          press "Save recipe" on any you like.
        </p>
      )}

      <div className="grid">
        {recipes.map((r) => (
          <div key={r.recipe_id} className="library-item">
            <RecipeCard r={r} note={r.my_rating ? `You rated ${r.my_rating}/5` : 'Not rated yet'} />
            <button type="button" className="link-btn" onClick={() => remove(r.recipe_id)}>
              Remove from library
            </button>
          </div>
        ))}
      </div>
    </>
  );
}