require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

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
module.exports = app;