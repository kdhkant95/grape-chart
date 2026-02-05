-- Drop the problematic recursive policy
DROP POLICY IF EXISTS "Users can view own and team profiles" ON public.profiles;

-- Create a simpler non-recursive policy
-- Users can view their own profile
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (user_id = auth.uid());

-- Users can view profiles of team members (using a function to avoid recursion)
CREATE OR REPLACE FUNCTION public.get_user_team_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT team_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Create policy for viewing team members
CREATE POLICY "Users can view team member profiles"
ON public.profiles
FOR SELECT
USING (
  team_id IS NOT NULL 
  AND team_id = public.get_user_team_id()
);