import { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import axios from 'axios';
import RecipeDetail from './RecipeDetail.jsx';
import './App.css';

const API = import.meta.env.VITE_API_URL;

function Home() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axios.get(`${API}/api/recipes`)
      .then((res) => setRecipes(res.data))
      .catch(() => setError('Could not load recipes.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h2>All Recipes</h2>
      {loading && <p>Loading...</p>}
      {error && <p>{error}</p>}
      <div className="grid">
        {recipes.map((r) => (
          <Link to={`/recipes/${r.recipe_id}`} className="card" key={r.recipe_id}>
            <h3>{r.recipe_name}</h3>
            <span className="badge">{r.difficulty}</span>
            <p>{r.description}</p>
            {r.calories != null && (
              <div className="card-meta">
                <span>{r.calories} kcal</span>
                <span>{r.serving_size_g} g</span>
                <span>Serves {r.servings}</span>
              </div>
            )}
          </Link>
        ))}
      </div>
    </>
  );
}

export default function App() {
  return (
    <>
      <header className="header">
        <Link to="/"><h1>TriniTaste</h1></Link>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipes/:id" element={<RecipeDetail />} />
        </Routes>
      </main>
    </>
  );
}