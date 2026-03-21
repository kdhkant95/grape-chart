-- Allow team leaders to remove(kick) members from their teams
-- Required for leader-only "강퇴" action (DELETE on public.team_members for other users)

DROP POLICY IF EXISTS "Team leaders can remove members" ON public.team_members;

CREATE POLICY "Team leaders can remove members"
ON public.team_members
FOR DELETE
USING (
  EXISTS (
    SELECT 1
    FROM public.teams t
    WHERE t.id = team_members.team_id
      AND t.leader_id = auth.uid()
  )
);

