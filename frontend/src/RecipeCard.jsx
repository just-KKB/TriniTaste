// =====================================================================
// Same recipe card for logged-in and guest users. 
// =====================================================================

import { Link } from 'react-router-dom';
import { StarDisplay } from './Stars.jsx';

export default function RecipeCard({ r, note }) {
  return (
    <Link to={`/recipes/${r.recipe_id}`} className="card">
      <h3>{r.recipe_name}</h3>
      <span className="badge">{r.difficulty}</span>
      <p>{r.description}</p>

      {/* Calories, grams and servings chips. If I can find it online unfortunately */}
      {r.calories != null && (
        <div className="card-meta">
          <span>{r.calories} kcal</span>
          <span>{r.serving_size_g} g</span>
          <span>Serves {r.servings}</span>
        </div>
      )}

      <div className="card-foot">
        <StarDisplay value={r.avg_rating} count={r.rating_count} />
        {note && <span className="card-note">{note}</span>}
      </div>
    </Link>
  );
}