import { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

const API = import.meta.env.VITE_API_URL;

export default function App() {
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
      <header className="header"><h1>TriniTaste</h1></header>
      <main className="container">
        <h2>All Recipes</h2>
        {loading && <p>Loading...</p>}
        {error && <p>{error}</p>}
        <div className="grid">
          {recipes.map((r) => (
            <div className="card" key={r.recipe_id}>
              <h3>{r.recipe_name}</h3>
              <span className="badge">{r.difficulty}</span>
              <p>{r.description}</p>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}