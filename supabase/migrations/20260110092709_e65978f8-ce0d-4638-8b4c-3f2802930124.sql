-- Create team_members junction table for many-to-many relationship
CREATE TABLE public.team_members (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  joined_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, team_id)
);

-- Enable RLS
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Users can view team members of their teams
CREATE POLICY "Users can view team members of their teams"
ON public.team_members
FOR SELECT
USING (
  auth.role() = 'authenticated'::text
  AND (
    user_id = auth.uid()
    OR team_id IN (SELECT tm.team_id FROM public.team_members tm WHERE tm.user_id = auth.uid())
  )
);

-- Users can join teams (insert)
CREATE POLICY "Users can join teams"
ON public.team_members
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can leave teams (delete their own membership)
CREATE POLICY "Users can leave teams"
ON public.team_members
FOR DELETE
USING (auth.uid() = user_id);

-- Update the get_user_team_id function to handle multiple teams (returns first team for backward compatibility)
CREATE OR REPLACE FUNCTION public.get_user_team_ids()
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT team_id FROM public.team_members WHERE user_id = auth.uid();
$$;

-- Update profiles policy to view team members using new table
DROP POLICY IF EXISTS "Users can view team member profiles" ON public.profiles;

CREATE POLICY "Users can view team member profiles"
ON public.profiles
FOR SELECT
USING (
  user_id IN (
    SELECT tm.user_id 
    FROM public.team_members tm 
    WHERE tm.team_id IN (SELECT public.get_user_team_ids())
  )
);