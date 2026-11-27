CREATE TABLE user_activity (
  activity_id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
  recipe_id INT REFERENCES recipes(recipe_id) ON DELETE SET NULL,
  activity_type VARCHAR(20),
  activity_date TIMESTAMP DEFAULT NOW()
);

-- NEW: not in your report, but the recommendation algorithm needs it
CREATE TABLE recipe_categories (
  recipe_id INT REFERENCES recipes(recipe_id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  PRIMARY KEY (recipe_id, category)
);

SELECT conrelid::regclass AS tbl, conname
FROM pg_constraint
WHERE contype = 'u' AND conrelid::regclass::text IN ('ratings', 'saved_recipes');