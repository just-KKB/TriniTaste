// =====================================================================
// App.jsx  (FRONTEND) - UPDATED
// The header (navigation) and the list of pages.
//
// HEADER DIFFERENCE:
//   GUEST        logo | Home | search box | "Guest" tag | Log in | Sign up
//   LOGGED-IN    logo | Home | My Library | For You | search box | avatar | Log out
//                (the avatar opens the Profile page)
//
// PAGE DIFFERENCE:
//   Open to all:       /  /recipes/:id  /login  /register
//   Logged-in only:    /library  /for-you  /profile  (guests go to /login)
// =====================================================================

import { useState } from 'react';
import { Routes, Route, Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import RequireAuth from './RequireAuth.jsx';
import Home from './Home.jsx';
import RecipeDetail from './RecipeDetail.jsx';
import Library from './Library.jsx';
import ForYou from './ForYou.jsx';
import Profile from './Profile.jsx';
import Login from './Login.jsx';
import Register from './Register.jsx';
import './App.css';

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [term, setTerm] = useState(''); // text in the search box

  // First two letters of the username, shown in the round avatar ("KB").
  const initials = user ? user.username.slice(0, 2).toUpperCase() : '';

  // Searching sends the user to the home page with ?q=their-word.
  const onSearch = (e) => {
    e.preventDefault();
    const t = term.trim();
    navigate(t ? `/?q=${encodeURIComponent(t)}` : '/');
  };

  return (
    <header className="header">
      {/* The brand: pot logo + site name. Clicking either goes Home.
          The logo file lives in frontend/public/favicon.svg, and files in
          "public" are served from the site root, so the address is /favicon.svg.
          alt="" because the logo is decoration next to the text name,
          so screen readers skip it instead of reading it twice. */}
      <Link to="/" className="brand" aria-label="TriniTaste home">
        <img src="/favicon.svg" alt="" width="38" height="38" className="brand-logo" />
        <h1>TriniTaste</h1>
      </Link>

      <nav className="nav-links" aria-label="Main">
        <NavLink to="/" end>Home</NavLink>
        {/* These two links exist ONLY for logged-in users */}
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
          {/* The avatar is a link to the Profile page */}
          <Link to="/profile" className="avatar" title="My profile" aria-label="My profile">{initials}</Link>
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
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        </Routes>
      </main>
    </>
  );
}