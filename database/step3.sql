ALTER TABLE user_preferences
ADD CONSTRAINT user_preferences_user_category_key UNIQUE (user_id, category);