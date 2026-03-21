-- Allow team leaders to delete(disband) their teams
-- Required for "팀 해체하기" feature (DELETE on public.teams)

DROP POLICY IF EXISTS "Team leaders can delete their teams" ON public.teams;

CREATE POLICY "Team leaders can delete their teams"
ON public.teams
FOR DELETE
USING (auth.uid() = leader_id);

