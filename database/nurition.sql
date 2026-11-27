ALTER TABLE recipes
  ADD COLUMN IF NOT EXISTS servings INT,
  ADD COLUMN IF NOT EXISTS serving_size_g INT,
  ADD COLUMN IF NOT EXISTS calories INT,
  ADD COLUMN IF NOT EXISTS protein_g INT,
  ADD COLUMN IF NOT EXISTS carbs_g INT,
  ADD COLUMN IF NOT EXISTS fat_g INT,
  ADD COLUMN IF NOT EXISTS fibre_g INT,
  ADD COLUMN IF NOT EXISTS sodium_mg INT;

UPDATE recipes SET servings=4, serving_size_g=350, calories=520, protein_g=30, carbs_g=62, fat_g=16, fibre_g=6, sodium_mg=700 WHERE recipe_name='Pelau';
UPDATE recipes SET servings=4, serving_size_g=250, calories=180, protein_g=5,  carbs_g=14, fat_g=12, fibre_g=5, sodium_mg=350 WHERE recipe_name='Callaloo';
UPDATE recipes SET servings=4, serving_size_g=300, calories=260, protein_g=32, carbs_g=9,  fat_g=10, fibre_g=2, sodium_mg=480 WHERE recipe_name='Stew Fish';
UPDATE recipes SET servings=4, serving_size_g=180, calories=330, protein_g=11, carbs_g=48, fat_g=11, fibre_g=7, sodium_mg=450 WHERE recipe_name='Doubles';
UPDATE recipes SET servings=4, serving_size_g=220, calories=380, protein_g=9,  carbs_g=62, fat_g=10, fibre_g=4, sodium_mg=420 WHERE recipe_name='Pepper Roti';