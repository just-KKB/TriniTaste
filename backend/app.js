require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

app.get('/api/recipes', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM recipes ORDER BY recipe_name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});
app.get('/api/recipes/:id', async (req, res) => {
  try {
    const recipe = await pool.query('SELECT * FROM recipes WHERE recipe_id = $1', [req.params.id]);
    if (recipe.rows.length === 0) return res.status(404).json({ error: 'Recipe not found' });

    const ingredients = await pool.query(
      `SELECT i.ingredient_name, ri.quantity
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.ingredient_id = ri.ingredient_id
       WHERE ri.recipe_id = $1`, [req.params.id]);

    const categories = await pool.query(
      'SELECT category FROM recipe_categories WHERE recipe_id = $1', [req.params.id]);

    res.json({
      ...recipe.rows[0],
      ingredients: ingredients.rows,
      categories: categories.rows.map((c) => c.category),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});
// ---------- AUTH HELPERS ----------
function makeToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not logged in' });
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ---------- REGISTER ----------
app.post('/api/register', async (req, res) => {
  try {
    const { username, email, password, preferences = [] } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const hash = await bcrypt.hash(password, 10);

    const created = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3) RETURNING user_id, username, email`,
      [username.trim(), email.trim().toLowerCase(), hash]
    );
    const user = created.rows[0];

    for (const category of preferences) {
      await pool.query(
        'INSERT INTO user_preferences (user_id, category, preference_score) VALUES ($1, $2, $3)',
        [user.user_id, category, 80]
      );
    }

    res.status(201).json({ token: makeToken(user.user_id), user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'That username or email is already registered.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------- LOGIN ----------
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    const row = result.rows[0];
    const ok = row && (await bcrypt.compare(password, row.password_hash));
    if (!ok) return res.status(401).json({ error: 'Incorrect email or password.' });

    res.json({
      token: makeToken(row.user_id),
      user: { user_id: row.user_id, username: row.username, email: row.email },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------- CURRENT USER ----------
app.get('/api/me', requireAuth, async (req, res) => {
  try {
    const u = await pool.query('SELECT user_id, username, email FROM users WHERE user_id = $1', [req.userId]);
    if (!u.rows[0]) return res.status(404).json({ error: 'User not found' });
    const prefs = await pool.query(
      'SELECT category, preference_score FROM user_preferences WHERE user_id = $1', [req.userId]);
    res.json({ ...u.rows[0], preferences: prefs.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});
module.exports = app;