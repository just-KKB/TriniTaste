require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

// ---------------------------------------------------------------------
// DIFICULT STUFF---ALWAYS KEEP TABS 
// ---------------------------------------------------------------------

// Creates a signed login ticket (JWT) that lasts 7 days.
function makeToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// Reads "Authorization: Bearer <token>" and returns the user id, or null.
function readUserId(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    return null;
  }
}

// MUST be logged in. Used on save, rate, library, recommendations.
// Guests get a 401 "Not logged in" response.
function requireAuth(req, res, next) {
  const userId = readUserId(req);
  if (!userId) return res.status(401).json({ error: 'Please log in to do that.' });
  req.userId = userId;
  next();
}

// MAY be logged in.
// Used on the recipe page so guests can read it but we can still log
// a "view" when a logged-in user opens it.
function optionalAuth(req, res, next) {
  req.userId = readUserId(req);
  next();
}

// Records what a user did (view / save / rating) in the user_activity
// table. The adaptive recommendation algorithm 
async function logActivity(userId, recipeId, type) {
  try {
    await pool.query(
      'INSERT INTO user_activity (user_id, recipe_id, activity_type) VALUES ($1, $2, $3)',
      [userId, recipeId, type]
    );
  } catch (err) {
    console.error('Activity log failed:', err.message);
  }
}

// ---------------------------------------------------------------------
// GET /api/recipes?q=pelau&category=Seafood      (guests allowed)
// Returns recipes with their average rating.
// ---------------------------------------------------------------------
app.get('/api/recipes', async (req, res) => {
  try {
    // Empty strings become null, "no filter".
    const q = (req.query.q || '').trim() || null;
    const category = (req.query.category || '').trim() || null;

    const result = await pool.query(
      `SELECT r.*,
              ROUND(AVG(rt.rating_value)::numeric, 1)::float AS avg_rating,
              COUNT(rt.rating_id)::int AS rating_count
       FROM recipes r
       LEFT JOIN ratings rt ON rt.recipe_id = r.recipe_id
       WHERE ($1::text IS NULL
              OR r.recipe_name ILIKE '%' || $1 || '%'
              OR EXISTS (SELECT 1
                         FROM recipe_ingredients ri
                         JOIN ingredients i ON i.ingredient_id = ri.ingredient_id
                         WHERE ri.recipe_id = r.recipe_id
                           AND i.ingredient_name ILIKE '%' || $1 || '%'))
         AND ($2::text IS NULL
              OR EXISTS (SELECT 1
                         FROM recipe_categories rc
                         WHERE rc.recipe_id = r.recipe_id AND rc.category = $2))
       GROUP BY r.recipe_id
       ORDER BY r.recipe_name`,
      [q, category]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// GET /api/top-rated        (guests allowed)
// The 3 highest-rated recipes, for the "Most Loved" section.
// ---------------------------------------------------------------------
app.get('/api/top-rated', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*,
              ROUND(AVG(rt.rating_value)::numeric, 1)::float AS avg_rating,
              COUNT(rt.rating_id)::int AS rating_count
       FROM recipes r
       JOIN ratings rt ON rt.recipe_id = r.recipe_id
       GROUP BY r.recipe_id
       ORDER BY avg_rating DESC, rating_count DESC
       LIMIT 3`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// GET /api/recipes/:id      (guests allowed)
// One recipe + ingredients + categories + rating summary.
// ---------------------------------------------------------------------
app.get('/api/recipes/:id', optionalAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(404).json({ error: 'Recipe not found' });

    const recipe = await pool.query('SELECT * FROM recipes WHERE recipe_id = $1', [id]);
    if (recipe.rows.length === 0) return res.status(404).json({ error: 'Recipe not found' });

    const ingredients = await pool.query(
      `SELECT i.ingredient_name, ri.quantity
       FROM recipe_ingredients ri
       JOIN ingredients i ON i.ingredient_id = ri.ingredient_id
       WHERE ri.recipe_id = $1`, [id]);

    const categories = await pool.query(
      'SELECT category FROM recipe_categories WHERE recipe_id = $1', [id]);

    // Average rating = sum of ratings / number of ratings (from the report).
    const stats = await pool.query(
      `SELECT ROUND(AVG(rating_value)::numeric, 1)::float AS avg_rating,
              COUNT(*)::int AS rating_count
       FROM ratings WHERE recipe_id = $1`, [id]);

    if (req.userId) await logActivity(req.userId, id, 'view');

    res.json({
      ...recipe.rows[0],
      ingredients: ingredients.rows,
      categories: categories.rows.map((c) => c.category),
      avg_rating: stats.rows[0].avg_rating,
      rating_count: stats.rows[0].rating_count,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// GET /api/recipes/:id/status      (LOGGED IN ONLY)
// User saved recipe??? WHat did they rate it??
// ---------------------------------------------------------------------
app.get('/api/recipes/:id/status', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const saved = await pool.query(
      'SELECT 1 FROM saved_recipes WHERE user_id = $1 AND recipe_id = $2', [req.userId, id]);
    const rating = await pool.query(
      'SELECT rating_value FROM ratings WHERE user_id = $1 AND recipe_id = $2', [req.userId, id]);
    res.json({
      saved: saved.rows.length > 0,
      myRating: rating.rows[0] ? rating.rows[0].rating_value : null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// POST /api/recipes/:id/save       (LOGGED IN ONLY)
// Adds the recipe to the user's library.
// ON CONFLICT DO NOTHING 
// ---------------------------------------------------------------------
app.post('/api/recipes/:id/save', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.query(
      `INSERT INTO saved_recipes (user_id, recipe_id) VALUES ($1, $2)
       ON CONFLICT (user_id, recipe_id) DO NOTHING`,
      [req.userId, id]
    );
    await logActivity(req.userId, id, 'save');
    res.json({ saved: true });
  } catch (err) {
    // 23503 = foreign key violation: that recipe id does not exist.
    if (err.code === '23503') return res.status(404).json({ error: 'Recipe not found' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// DELETE /api/recipes/:id/save     (LOGGED IN ONLY)
// Removes the recipe from the user's library.
// ---------------------------------------------------------------------
app.delete('/api/recipes/:id/save', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.query('DELETE FROM saved_recipes WHERE user_id = $1 AND recipe_id = $2', [req.userId, id]);
    res.json({ saved: false });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// POST /api/recipes/:id/rate       (LOGGED IN ONLY)
// Body: { rating: 1-5 }. One rating per user per recipe: rating again
// UPDATES the old one
// ---------------------------------------------------------------------
app.post('/api/recipes/:id/rate', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rating = Number(req.body.rating);

    // Server-side validation: only whole numbers 1 to 5 are accepted.
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be a whole number from 1 to 5.' });
    }

    await pool.query(
      `INSERT INTO ratings (user_id, recipe_id, rating_value) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, recipe_id) DO UPDATE SET rating_value = EXCLUDED.rating_value`,
      [req.userId, id, rating]
    );
    await logActivity(req.userId, id, 'rating');

    // Send back the new average so the page updates instantly.
    const stats = await pool.query(
      `SELECT ROUND(AVG(rating_value)::numeric, 1)::float AS avg_rating,
              COUNT(*)::int AS rating_count
       FROM ratings WHERE recipe_id = $1`, [id]);
    res.json(stats.rows[0]);
  } catch (err) {
    if (err.code === '23503') return res.status(404).json({ error: 'Recipe not found' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// GET /api/library                 (LOGGED IN ONLY)
// Every recipe this user saved and plus the rating they gave it.
// ---------------------------------------------------------------------
app.get('/api/library', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*,
              mine.rating_value AS my_rating,
              ROUND(avg_all.avg_val::numeric, 1)::float AS avg_rating,
              COALESCE(avg_all.cnt, 0)::int AS rating_count
       FROM saved_recipes sr
       JOIN recipes r ON r.recipe_id = sr.recipe_id
       LEFT JOIN ratings mine ON mine.recipe_id = r.recipe_id AND mine.user_id = sr.user_id
       LEFT JOIN (SELECT recipe_id, AVG(rating_value) AS avg_val, COUNT(*) AS cnt
                  FROM ratings GROUP BY recipe_id) avg_all ON avg_all.recipe_id = r.recipe_id
       WHERE sr.user_id = $1
       ORDER BY sr.save_id DESC`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// GET /api/recommendations         (LOGGED IN ONLY)
// THE RECOMMENDATION ALGORITHM
//   1. Take the user's stored taste preferences (category + score).
// ---------------------------------------------------------------------
app.get('/api/recommendations', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*,
              COALESCE(SUM(up.preference_score), 0)::int AS match_score,
              ARRAY_AGG(DISTINCT rc.category)
                FILTER (WHERE up.preference_id IS NOT NULL) AS matched,
              ROUND(rs.avg_val::numeric, 1)::float AS avg_rating,
              COALESCE(rs.cnt, 0)::int AS rating_count
       FROM recipes r
       JOIN recipe_categories rc ON rc.recipe_id = r.recipe_id
       LEFT JOIN user_preferences up
              ON up.user_id = $1 AND up.category = rc.category
       LEFT JOIN (SELECT recipe_id, AVG(rating_value) AS avg_val, COUNT(*) AS cnt
                  FROM ratings GROUP BY recipe_id) rs ON rs.recipe_id = r.recipe_id
       GROUP BY r.recipe_id, rs.avg_val, rs.cnt
       HAVING COALESCE(SUM(up.preference_score), 0) > 0
       ORDER BY match_score DESC, rs.avg_val DESC NULLS LAST, r.recipe_name
       LIMIT 12`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// =====================================================================
// AUTHENTICATION
// =====================================================================

// POST /api/register - create account + save the chosen tastes.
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

    const hash = await bcrypt.hash(password, 10); // salted bcrypt hash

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

// POST /api/login - check email + password, return a token.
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

// GET /api/me - the logged-in user's details + saved tastes.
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
// =====================================================================
// ADAPTIVE PREFERENCES + PROFILE
// =====================================================================

// Only these tastes are allowed to be saved (same list as the sign-up page).
const VALID_TASTES = ['Spicy', 'Curry', 'Seafood', 'Rice Dishes', 'Vegetarian',
  'Sunday Lunch', 'Beginner', 'Breads', 'Soups', 'Street Food'];

// ---- ADAPTIVE ALGORITHM SETTINGS ----
// Each action is worth points: viewing = 1, rating = 2, saving = 3.
// A taste the user does NOT have in their profile is flagged as a "shift"
// when, inside the last 30 days, it has gathered at least:
const SHIFT_MIN_SCORE = 6;  // total activity points for that taste
const SHIFT_MIN_DAYS = 1;   // number of different days it was explored
// DEMO: 1 lets you test the notice in one sitting.
// REAL USE: set to 2 or more so one browsing session cannot trigger it.

// ---------------------------------------------------------------------
app.get('/api/preference-shift', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT rc.category,
              SUM(CASE ua.activity_type WHEN 'save' THEN 3 WHEN 'rating' THEN 2 ELSE 1 END)::int AS score,
              COUNT(DISTINCT DATE(ua.activity_date))::int AS active_days
       FROM user_activity ua
       JOIN recipe_categories rc ON rc.recipe_id = ua.recipe_id
       WHERE ua.user_id = $1
         AND ua.activity_type IN ('view', 'save', 'rating')
         AND ua.activity_date > GREATEST(
               COALESCE((SELECT MAX(activity_date) FROM user_activity
                         WHERE user_id = $1 AND activity_type = 'shift_reviewed'),
                        'epoch'::timestamp),
               (NOW() - INTERVAL '30 days')::timestamp)
         AND rc.category NOT IN (SELECT category FROM user_preferences WHERE user_id = $1)
       GROUP BY rc.category
       HAVING SUM(CASE ua.activity_type WHEN 'save' THEN 3 WHEN 'rating' THEN 2 ELSE 1 END) >= $2
          AND COUNT(DISTINCT DATE(ua.activity_date)) >= $3
       ORDER BY score DESC
       LIMIT 3`,
      [req.userId, SHIFT_MIN_SCORE, SHIFT_MIN_DAYS]
    );
    res.json(result.rows); // empty list = no shift detected
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// POST /api/preference-shift/accept   (LOGGED IN ONLY)
// The user said "yes, add these to my tastes".
// Adds each taste with a score of 70, then records a "reviewed" marker.
// ---------------------------------------------------------------------
app.post('/api/preference-shift/accept', requireAuth, async (req, res) => {
  try {
    const cats = Array.isArray(req.body.categories)
      ? req.body.categories.filter((c) => VALID_TASTES.includes(c))
      : [];
    for (const category of cats) {
      await pool.query(
        `INSERT INTO user_preferences (user_id, category, preference_score)
         VALUES ($1, $2, 70)
         ON CONFLICT (user_id, category) DO NOTHING`,
        [req.userId, category]
      );
    }
    await logActivity(req.userId, null, 'shift_reviewed');
    res.json({ added: cats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ---------------------------------------------------------------------
// POST /api/preference-shift/dismiss   (LOGGED IN ONLY)
// The user said "not now". We record the marker so the same
// activity does not trigger the notice again.
// ---------------------------------------------------------------------
app.post('/api/preference-shift/dismiss', requireAuth, async (req, res) => {
  await logActivity(req.userId, null, 'shift_reviewed');
  res.json({ dismissed: true });
});

// ---------------------------------------------------------------------
// PUT /api/preferences             (LOGGED IN ONLY)
// Saves the whole taste profile from the Profile page.
// Body: { preferences: [{ category: "Spicy", score: 90 }, ...] }
// A database TRANSACTION makes it all-or-nothing: if anything fails the
// old profile is kept (ROLLBACK), so a user is never left half-updated.
// ---------------------------------------------------------------------
app.put('/api/preferences', requireAuth, async (req, res) => {
  const list = Array.isArray(req.body.preferences) ? req.body.preferences : [];

  // Keep only allowed tastes, clamp each score to 10-100, remove duplicates.
  const clean = [...new Map(
    list
      .filter((p) => VALID_TASTES.includes(p.category))
      .map((p) => [p.category, {
        category: p.category,
        score: Math.min(100, Math.max(10, parseInt(p.score, 10) || 80)),
      }])
  ).values()];

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query('DELETE FROM user_preferences WHERE user_id = $1', [req.userId]);
    for (const p of clean) {
      await client.query(
        'INSERT INTO user_preferences (user_id, category, preference_score) VALUES ($1, $2, $3)',
        [req.userId, p.category, p.score]
      );
    }
    await client.query('COMMIT');

    // Saving the profile by hand also counts as "reviewed".
    await logActivity(req.userId, null, 'shift_reviewed');
    res.json({ preferences: clean });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    if (client) client.release(); // always give the connection back to the pool
  }
});

// ---------------------------------------------------------------------
// GET /api/activity                (LOGGED IN ONLY)
// Counters and the 8 most recent actions, for the Profile page.
// ---------------------------------------------------------------------
app.get('/api/activity', requireAuth, async (req, res) => {
  try {
    const recent = await pool.query(
      `SELECT ua.activity_type, ua.activity_date, r.recipe_id, r.recipe_name
       FROM user_activity ua
       JOIN recipes r ON r.recipe_id = ua.recipe_id
       WHERE ua.user_id = $1 AND ua.activity_type IN ('view', 'save', 'rating')
       ORDER BY ua.activity_date DESC
       LIMIT 8`,
      [req.userId]
    );
    const stats = await pool.query(
      `SELECT (SELECT COUNT(*) FROM saved_recipes WHERE user_id = $1)::int AS saved,
              (SELECT COUNT(*) FROM ratings WHERE user_id = $1)::int AS rated,
              (SELECT COUNT(*) FROM user_activity
                WHERE user_id = $1 AND activity_type = 'view')::int AS views`,
      [req.userId]
    );
    res.json({ stats: stats.rows[0], recent: recent.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});
module.exports = app;

