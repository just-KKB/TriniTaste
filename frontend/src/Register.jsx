import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './AuthContext.jsx';
import usePageTitle from './usePageTitle.js';


const API = import.meta.env.VITE_API_URL;
const TASTES = ['Spicy', 'Curry', 'Seafood', 'Rice Dishes', 'Vegetarian',
  'Sunday Lunch', 'Beginner', 'Breads', 'Soups', 'Street Food'];

export default function Register() {
    usePageTitle('Sign up');

  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [preferences, setPreferences] = useState([]);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const toggleTaste = (taste) =>
    setPreferences((prev) =>
      prev.includes(taste) ? prev.filter((t) => t !== taste) : [...prev, taste]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.post(`${API}/api/register`, { ...form, preferences });
      login(res.data);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create account. Please try again.');
    }
  };

  return (
    <div className="auth-box">
      <h2>Create your account</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="username">Username</label>
        <input id="username" value={form.username} onChange={update('username')} required />

        <label htmlFor="email">Email address</label>
        <input id="email" type="email" value={form.email} onChange={update('email')} required />

        <label htmlFor="password">Password (at least 8 characters)</label>
        <input id="password" type="password" value={form.password}
          onChange={update('password')} minLength={8} required />

        <label>Select your taste preferences</label>
        <div className="chips">
          {TASTES.map((t) => (
            <button type="button" key={t}
              className={preferences.includes(t) ? 'chip chip-on' : 'chip'}
              aria-pressed={preferences.includes(t)}
              onClick={() => toggleTaste(t)}>
              {t}
            </button>
          ))}
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn">Create account</button>
      </form>
      <p>Already have an account? <Link to="/login"><strong>Log in</strong></Link></p>
    </div>
  );
}