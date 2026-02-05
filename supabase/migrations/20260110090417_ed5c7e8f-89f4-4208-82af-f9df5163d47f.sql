-- Drop the overly permissive public policy
DROP POLICY IF EXISTS "Anyone can view teams" ON public.teams;

-- Create authenticated-only policy for viewing teams
CREATE POLICY "Authenticated users can view teams"
ON public.teams
FOR SELECT
USING (auth.role() = 'authenticated'::text);