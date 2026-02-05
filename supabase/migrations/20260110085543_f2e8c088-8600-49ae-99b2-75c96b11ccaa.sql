-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Create new policy: Users can view their own profile and team member profiles
CREATE POLICY "Users can view own and team profiles"
ON public.profiles
FOR SELECT
USING (
  user_id = auth.uid()
  OR (
    auth.role() = 'authenticated'
    AND team_id IS NOT NULL
    AND team_id IN (
      SELECT team_id FROM public.profiles WHERE user_id = auth.uid()
    )
  )
);