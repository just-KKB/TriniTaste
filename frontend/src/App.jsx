import { useState } from 'react';
import { Routes, Route, Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import RequireAuth from './RequireAuth.jsx';
import Home from './Home.jsx';
import RecipeDetail from './RecipeDetail.jsx';
import Library from './Library.jsx';
import ForYou from './ForYou.jsx';
import Login from './Login.jsx';
import Register from './Register.jsx';
import './App.css';

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [term, setTerm] = useState(''); // text in the search box

  // First two letters of the username
  const initials = user ? user.username.slice(0, 2).toUpperCase() : '';

  // Searching sends the user to the home page with ?q=their-word.
  const onSearch = (e) => {
    e.preventDefault();
    const t = term.trim();
    navigate(t ? `/?q=${encodeURIComponent(t)}` : '/');
  };

  return (
    <header className="header">
      <Link to="/" className="brand"><h1>TriniTaste</h1></Link>

      <nav className="nav-links" aria-label="Main">
        <NavLink to="/" end>Home</NavLink>
        {/* ONLY for logged-in users */}
        {user && <NavLink to="/library">My Library</NavLink>}
        {user && <NavLink to="/for-you">For You</NavLink>}
      </nav>

      <form className="search-form" onSubmit={onSearch} role="search">
        <label htmlFor="site-search" className="sr-only">Search recipes or ingredients</label>
        <input id="site-search" value={term} onChange={(e) => setTerm(e.target.value)}
          placeholder="Search recipes or ingredients" />
        <button type="submit" className="nav-btn">Search</button>
      </form>

      {user ? (
        <div className="nav-user">
          <span className="avatar" title={user.username}>{initials}</span>
          <button type="button" className="nav-btn" onClick={logout}>Log out</button>
        </div>
      ) : (
        <div className="nav-guest">
          <span className="guest-pill">Guest</span>
          <Link to="/login">Log in</Link>
          <Link to="/register">Sign up</Link>
        </div>
      )}
    </header>
  );
}

export default function App() {
  return (
    <>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipes/:id" element={<RecipeDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          {/* Wrapped in RequireAuth: guests are redirected to /login */}
          <Route path="/library" element={<RequireAuth><Library /></RequireAuth>} />
          <Route path="/for-you" element={<RequireAuth><ForYou /></RequireAuth>} />
        </Routes>
      </main>
    </>
  );
}