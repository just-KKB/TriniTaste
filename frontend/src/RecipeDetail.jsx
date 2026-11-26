import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export default function RecipeDetail() {
  const { id } = useParams();
  const [recipe, setRecipe] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/api/recipes/${id}`)
      .then((res) => setRecipe(res.data))
      .catch(() => setError('Recipe not found.'));
  }, [id]);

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