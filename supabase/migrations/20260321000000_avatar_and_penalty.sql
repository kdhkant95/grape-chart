-- Avatar type on profiles (image vs initial)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_type TEXT NOT NULL DEFAULT 'initial'
    CHECK (avatar_type IN ('image', 'initial'));

-- Per-team penalty flag on team_members (밤티 포도)
ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS is_penalty BOOLEAN NOT NULL DEFAULT FALSE;

-- Only team leaders can toggle penalty for members
DROP POLICY IF EXISTS "Team leaders can toggle member penalty" ON public.team_members;
CREATE POLICY "Team leaders can toggle member penalty"
ON public.team_members
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id = team_members.team_id
      AND t.leader_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id = team_members.team_id
      AND t.leader_id = auth.uid()
  )
);
