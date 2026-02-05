-- Drop problematic recursive policies
DROP POLICY IF EXISTS "Users can view team members of their teams" ON public.team_members;
DROP POLICY IF EXISTS "Users can view team member profiles" ON public.profiles;

-- Create security definer function to check team membership
CREATE OR REPLACE FUNCTION public.is_team_member(_user_id uuid, _team_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members 
    WHERE user_id = _user_id AND team_id = _team_id
  );
$$;

-- Create security definer function to get user's team IDs
CREATE OR REPLACE FUNCTION public.get_user_team_ids(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT team_id FROM public.team_members WHERE user_id = _user_id;
$$;

-- Create non-recursive policy for team_members
CREATE POLICY "Users can view own team memberships"
ON public.team_members
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Users can view other members of their teams"
ON public.team_members
FOR SELECT
USING (
  team_id IN (SELECT public.get_user_team_ids(auth.uid()))
);

-- Create non-recursive policy for profiles
CREATE POLICY "Users can view team member profiles"
ON public.profiles
FOR SELECT
USING (
  user_id IN (
    SELECT tm.user_id 
    FROM public.team_members tm 
    WHERE tm.team_id IN (SELECT public.get_user_team_ids(auth.uid()))
  )
);