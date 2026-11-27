INSERT INTO ingredients (ingredient_name) VALUES
('Chicken'),('Parboiled rice'),('Pigeon peas'),('Coconut milk'),('Brown sugar'),
('Green seasoning'),('Garlic'),('Cooking oil'),('Salt'),('Black pepper'),
('Dasheen bush'),('Okra'),('Pumpkin'),('Onion'),('Thyme'),('Scotch bonnet pepper'),
('Kingfish'),('Tomato'),('Lime'),('Flour'),('Baking powder'),('Turmeric'),
('Channa'),('Geera'),('Yeast'),('Potato'),('Pepper sauce')
ON CONFLICT (ingredient_name) DO NOTHING;

-- RECIPES
INSERT INTO recipes (recipe_name, description, difficulty, instructions, video_link) VALUES
('Pelau',
 'A hearty one-pot rice dish cooked with pigeon peas, coconut milk and browned chicken. A true Trinbagonian staple.',
 'Medium',
 'Season the chicken with green seasoning, garlic, salt and black pepper. Marinate for at least 30 minutes.
Heat oil in a heavy pot. Add brown sugar and caramelise until dark amber.
Add the seasoned chicken and coat with the browning. Cook for 8-10 minutes, stirring occasionally.
Add washed rice, drained pigeon peas, coconut milk and water. Stir well to combine.
Bring to a boil, then reduce to low heat. Cover and cook 20-25 minutes until the rice is tender.',
 NULL),
('Callaloo',
 'A smooth, savoury soup of dasheen bush, okra and pumpkin simmered in coconut milk.',
 'Easy',
 'Wash and chop the dasheen bush, okra and pumpkin.
Place everything in a pot with onion, garlic, thyme, a whole Scotch bonnet pepper and coconut milk.
Add water and simmer on medium heat for 30 minutes until the pumpkin is soft.
Remove the pepper, then blend with a swizzle stick or blender until smooth.
Season with salt to taste and serve hot.',
 NULL),
('Stew Fish',
 'Kingfish seasoned and stewed in a rich tomato and herb gravy.',
 'Medium',
 'Clean the fish with lime and water, then season with green seasoning, garlic, salt and pepper.
Brown sugar in hot oil, then add the fish and sear lightly on both sides.
Add onion, tomato, thyme and a little water.
Cover and simmer gently for 20 minutes until the fish is cooked and the gravy has thickened.',
 NULL),
('Doubles',
 'Trinidad''s most loved street food: soft fried bara filled with curried channa.',
 'Hard',
 'Mix flour, baking powder, yeast, turmeric and geera. Add warm water and knead into a soft dough.
Rest the dough for at least 1 hour until it rises.
Boil the channa until soft, then simmer with geera, garlic, onion and salt until thick.
Shape small flat rounds and fry in hot oil until lightly golden.
Fill each pair of bara with channa and top with pepper sauce.',
 NULL),
('Pepper Roti',
 'Soft roti stuffed with a spicy potato and pepper filling.',
 'Hard',
 'Mix flour and baking powder with water and knead into a soft dough. Rest for 30 minutes.
Boil and mash the potato, then mix with geera, onion, salt and chopped pepper.
Flatten a ball of dough, add the filling, then fold and seal it.
Roll out and cook on a hot tawa with a little oil, flipping until golden on both sides.',
 NULL);

-- RECIPE INGREDIENTS
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity)
SELECT r.recipe_id, i.ingredient_id, v.qty
FROM (VALUES
 ('Pelau','Chicken','500 g'),('Pelau','Parboiled rice','2 cups'),('Pelau','Pigeon peas','1 tin'),
 ('Pelau','Coconut milk','1 cup'),('Pelau','Brown sugar','2 tbsp'),('Pelau','Green seasoning','3 tbsp'),
 ('Pelau','Garlic','4 cloves'),('Pelau','Cooking oil','2 tbsp'),
 ('Callaloo','Dasheen bush','1 bunch'),('Callaloo','Okra','8 pods'),('Callaloo','Pumpkin','1 cup'),
 ('Callaloo','Coconut milk','1 cup'),('Callaloo','Onion','1 medium'),('Callaloo','Garlic','3 cloves'),
 ('Callaloo','Thyme','3 sprigs'),('Callaloo','Scotch bonnet pepper','1 whole'),
 ('Stew Fish','Kingfish','500 g'),('Stew Fish','Lime','1'),('Stew Fish','Green seasoning','2 tbsp'),
 ('Stew Fish','Garlic','3 cloves'),('Stew Fish','Onion','1 medium'),('Stew Fish','Tomato','2'),
 ('Stew Fish','Thyme','2 sprigs'),('Stew Fish','Brown sugar','1 tbsp'),('Stew Fish','Cooking oil','2 tbsp'),
 ('Doubles','Flour','3 cups'),('Doubles','Baking powder','1 tsp'),('Doubles','Yeast','1 tsp'),
 ('Doubles','Turmeric','1 tsp'),('Doubles','Geera','2 tsp'),('Doubles','Channa','2 cups'),
 ('Doubles','Garlic','3 cloves'),('Doubles','Pepper sauce','to taste'),
 ('Pepper Roti','Flour','3 cups'),('Pepper Roti','Baking powder','1 tsp'),('Pepper Roti','Potato','3 medium'),
 ('Pepper Roti','Geera','1 tsp'),('Pepper Roti','Onion','1 medium'),('Pepper Roti','Scotch bonnet pepper','1')
) AS v(rname, iname, qty)
JOIN recipes r ON r.recipe_name = v.rname
JOIN ingredients i ON i.ingredient_name = v.iname;

-- CATEGORIES (used by the recommendation algorithm)
INSERT INTO recipe_categories (recipe_id, category)
SELECT r.recipe_id, v.cat
FROM (VALUES
 ('Pelau','Rice Dishes'),('Pelau','Sunday Lunch'),
 ('Callaloo','Vegetarian'),('Callaloo','Soups'),('Callaloo','Beginner'),
 ('Stew Fish','Seafood'),('Stew Fish','Spicy'),
 ('Doubles','Street Food'),('Doubles','Vegetarian'),('Doubles','Curry'),
 ('Pepper Roti','Spicy'),('Pepper Roti','Vegetarian'),('Pepper Roti','Breads')
) AS v(rname, cat)
JOIN recipes r ON r.recipe_name = v.rname;