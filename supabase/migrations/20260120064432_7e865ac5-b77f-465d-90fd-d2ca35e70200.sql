-- Add practice song columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN practice_song_name TEXT,
ADD COLUMN practice_song_url TEXT;